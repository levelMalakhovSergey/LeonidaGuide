// Step "save": store the source, then either merge it into an existing post on the same topic or create a draft.
import { and, eq, ne, sql } from "drizzle-orm";
import { schema } from "@leonida/db";
import { guidePointTypeByCategory, locales, slugify, type GeneratedGuide, type GuideBody, type VideoAnalysis } from "@leonida/shared";
import type { PlaceCandidate } from "../places";
import type { Db } from "../db";
import type { VideoMeta } from "../sources/youtube";

const { categories, mapLocations, postSources, postTags, postTranslations, posts, sources, tags, apiUsage } = schema;

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

export async function upsertSource(db: Db | Tx, v: VideoMeta, patch: Partial<typeof sources.$inferInsert> = {}) {
  const values = {
    platform: v.platform, externalId: v.externalId, url: v.url, authorName: v.authorName, authorUrl: v.authorUrl,
    title: v.title, description: v.description, thumbnailUrl: v.thumbnailUrl, durationSec: v.durationSec,
    publishedAt: v.publishedAt, raw: v.raw, ...patch,
  };
  const [row] = await db.insert(sources).values(values)
    .onConflictDoUpdate({ target: [sources.platform, sources.externalId], set: { ...values, fetchedAt: sql`now()` } })
    .returning({ id: sources.id, stage: sources.stage });
  return row!;
}

export async function findSource(db: Db, v: Pick<VideoMeta, "platform" | "externalId">) {
  const [row] = await db.select({ id: sources.id, stage: sources.stage }).from(sources)
    .where(and(eq(sources.platform, v.platform), eq(sources.externalId, v.externalId)));
  return row;
}

async function uniqueSlug(tx: Tx, base: string) {
  const root = base.slice(0, 70).replace(/-+$/, "") || "guide";
  for (let i = 1; ; i++) {
    const slug = i === 1 ? root : `${root}-${i}`;
    const [hit] = await tx.select({ id: posts.id }).from(posts).where(eq(posts.slug, slug));
    if (!hit) return slug;
  }
}

export type SaveResult =
  | { kind: "skipped"; sourceId: string; reason: string }
  | { kind: "merged"; sourceId: string; postId: string; slug: string; point?: string }
  | { kind: "created"; sourceId: string; postId: string; slug: string; point?: string };

/** The guide's point on the map as a draft (published together with the post), unless the post has one already. */
async function autoPlacePoint(tx: Tx, postId: string, slug: string, g: GuideBody, place: PlaceCandidate, videoUrl: string) {
  const [has] = await tx.select({ id: mapLocations.id }).from(mapLocations).where(eq(mapLocations.postId, postId)).limit(1);
  if (has) return undefined;
  const label = `${place.name} (${place.kind})`;
  await tx.insert(mapLocations).values({
    id: `p-${postId}`, slug, type: guidePointTypeByCategory[g.category], region: place.region, x: place.x, y: place.y,
    radiusM: place.radiusM,
    title: Object.fromEntries(locales.map((l) => [l, g.translations[l].title])) as Record<(typeof locales)[number], string>,
    text: Object.fromEntries(locales.map((l) => [l, g.translations[l].summary])) as Record<(typeof locales)[number], string>,
    sources: [videoUrl], postId, status: "draft", autoPlaced: label,
  }).onConflictDoNothing();
  return label;
}

/** Saves the outcome of analysis + generation for one video, in one transaction. */
export async function saveResult(db: Db, v: VideoMeta, analysis: VideoAnalysis, result: GeneratedGuide, promptVersion: string, place: PlaceCandidate | null = null): Promise<SaveResult> {
  return db.transaction(async (tx) => {
    const base = { analysis, promptVersion, processedAt: new Date(), error: null };
    if (!result.relevant || !result.guide) {
      const s = await upsertSource(tx, v, { ...base, stage: "skipped", error: result.reason });
      return { kind: "skipped", sourceId: s.id, reason: result.reason };
    }
    const g = result.guide;
    const s = await upsertSource(tx, v, { ...base, stage: "generated" });

    // Same topic already has a (non-rejected) post → attach this video as an extra source.
    const [existing] = await tx.select({ id: posts.id, slug: posts.slug }).from(posts)
      .where(and(eq(posts.topicKey, g.topicKey), ne(posts.status, "rejected"))).limit(1);
    if (existing) {
      await tx.insert(postSources).values({ postId: existing.id, sourceId: s.id, isPrimary: false }).onConflictDoNothing();
      const point = place ? await autoPlacePoint(tx, existing.id, existing.slug, g, place, v.url) : undefined;
      return { kind: "merged", sourceId: s.id, postId: existing.id, slug: existing.slug, ...(point && { point }) };
    }

    const [cat] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.slug, g.category));
    if (!cat) throw new Error(`Category "${g.category}" is not in the database — run pnpm db:seed`);
    const slug = await uniqueSlug(tx, slugify(g.translations.en.title));
    const [post] = await tx.insert(posts).values({
      slug, categoryId: cat.id, status: "draft", topicKey: g.topicKey, coverImageUrl: v.thumbnailUrl,
    }).returning({ id: posts.id });
    const postId = post!.id;

    await tx.insert(postTranslations).values(locales.map((l) => ({
      postId, locale: l, title: g.translations[l].title, summary: g.translations[l].summary,
      steps: g.translations[l].steps.map((st) => (st.videoSec === null ? { text: st.text } : { text: st.text, videoSec: st.videoSec })),
    })));
    await tx.insert(postSources).values({ postId, sourceId: s.id, isPrimary: true });

    for (const t of [...new Set(g.tags)]) {
      const [tag] = await tx.insert(tags).values({ slug: t }).onConflictDoUpdate({ target: tags.slug, set: { slug: t } }).returning({ id: tags.id });
      await tx.insert(postTags).values({ postId, tagId: tag!.id }).onConflictDoNothing();
    }
    const point = place ? await autoPlacePoint(tx, postId, slug, g, place, v.url) : undefined;
    return { kind: "created", sourceId: s.id, postId, slug, ...(point && { point }) };
  });
}

/** Adds API usage for today (UTC): YouTube quota units, or LLM tokens. */
export async function addUsage(db: Db, api: "youtube" | "gemini" | "claude", units: number) {
  if (!units) return;
  const day = new Date().toISOString().slice(0, 10);
  await db.insert(apiUsage).values({ day, api, units })
    .onConflictDoUpdate({ target: [apiUsage.day, apiUsage.api], set: { units: sql`${apiUsage.units} + ${units}` } });
}

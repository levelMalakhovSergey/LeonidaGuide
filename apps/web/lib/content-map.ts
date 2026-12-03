// Pure mapping from Supabase rows to the site's Guide / MapPoint shapes (unit-tested; no network here).
import { categorySlugs, locales, type Locale } from "@leonida/shared";
import { z } from "zod";
import type { Guide, L, MapPoint, MapPointType, Source } from "./data";
import { regionAt } from "./regions";

// ---------- rows ----------

const one = <T extends z.ZodType>(s: T) => z.union([s, z.array(s).transform((a) => a[0] ?? null)]).nullable();
export const guideRow = z.object({
  slug: z.string(),
  published_at: z.string().nullable(),
  created_at: z.string(),
  categories: one(z.object({ slug: z.enum(categorySlugs) })),
  post_translations: z.array(z.object({
    locale: z.enum(locales), title: z.string(), summary: z.string(),
    steps: z.array(z.object({ text: z.string(), videoSec: z.number().optional() })).catch([]),
  })),
  post_sources: z.array(z.object({
    is_primary: z.boolean(),
    sources: one(z.object({
      platform: z.enum(["youtube", "tiktok"]), external_id: z.string(), url: z.string(),
      author_name: z.string().nullable(), author_url: z.string().nullable(), thumbnail_url: z.string().nullable(),
      analysis: z.object({ bestFrameSec: z.number().nullable().optional() }).passthrough().nullable().catch(null),
    })),
  })),
  map_locations: z.array(z.object({ id: z.string() })).catch([]),
});

export const GUIDE_SELECT = "slug, published_at, created_at, categories(slug), post_translations(locale, title, summary, steps), " +
  "post_sources(is_primary, sources(platform, external_id, url, author_name, author_url, thumbnail_url, analysis)), map_locations(id)";

export function toGuide(r: z.infer<typeof guideRow>): Guide | null {
  if (!r.categories) return null;
  const tr = (l: Locale) => r.post_translations.find((x) => x.locale === l) ?? r.post_translations[0];
  if (!tr("ru")) return null;
  const L = (f: (x: NonNullable<ReturnType<typeof tr>>) => string): L => ({ ru: f(tr("ru")!), en: f(tr("en")!), pl: f(tr("pl")!) });
  const ruSteps = tr("ru")!.steps;
  const steps: L[] = ruSteps.map((_, i) => ({
    ru: tr("ru")!.steps[i]?.text ?? "", en: tr("en")!.steps[i]?.text ?? "", pl: tr("pl")!.steps[i]?.text ?? "",
  }));
  const ordered = [...r.post_sources].sort((a, b) => Number(b.is_primary) - Number(a.is_primary));
  const sources: Source[] = ordered.flatMap(({ sources: s }) => s ? [{
    platform: s.platform, author: s.author_name ?? "", handle: s.author_name ?? "", url: s.url, videoId: s.external_id,
    ...(s.thumbnail_url ? { thumbnail: s.thumbnail_url } : {}),
  }] : []);
  if (!sources.length) return null;
  const best = ordered[0]?.sources?.analysis?.bestFrameSec;
  return {
    slug: r.slug,
    category: r.categories.slug,
    title: L((x) => x.title),
    summary: L((x) => x.summary),
    steps,
    stepSec: ruSteps.map((s) => s.videoSec ?? null),
    ...(typeof best === "number" ? { bestFrameSec: best } : {}),
    ...(r.map_locations[0] ? { mapPoint: r.map_locations[0].id } : {}),
    publishedAt: (r.published_at ?? r.created_at).slice(0, 10),
    sources,
  };
}

export const locationRow = z.object({
  id: z.string(), type: z.string(), x: z.number(), y: z.number(), radius_m: z.number().nullable(),
  title: z.record(z.string(), z.string()), text: z.record(z.string(), z.string()).nullable(),
  posts: one(z.object({ slug: z.string(), status: z.string() })),
});
const asL = (v: Record<string, string> | null | undefined): L | undefined =>
  v && (v.ru || v.en) ? { ru: v.ru ?? v.en ?? "", en: v.en ?? v.ru ?? "", pl: v.pl ?? v.en ?? v.ru ?? "" } : undefined;

export function toMapPoints(data: unknown, types: readonly MapPointType[]): MapPoint[] {
  return locationRow.array().parse(data).flatMap((r) => {
    const title = asL(r.title);
    if (!title || !types.includes(r.type as MapPointType)) return [];
    const text = asL(r.text);
    return [{
      id: r.id, type: r.type as MapPointType, x: r.x, y: r.y, region: regionAt(r.x, r.y), title,
      ...(text && !r.radius_m ? { text } : {}),
      ...(r.posts?.status === "published" ? { href: `/guide/${r.posts.slug}` } : {}),
      ...(r.radius_m ? { find: { text: text ?? title, status: "confirmed" as const, sources: [], r: r.radius_m } } : {}),
    }];
  });
}

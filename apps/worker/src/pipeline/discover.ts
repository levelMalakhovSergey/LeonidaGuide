// Batch run: find new GTA 6 guide Shorts on YouTube and push them through the one-video pipeline.
//
//   search  — a few generic queries (rotating) + a few topics from the `topics` table   (100 quota units each)
//   dedupe  — drop videos already in `sources`
//   filter  — videos.list in batches of 50 (1 unit per batch) + cheap checks on metadata, no LLM:
//             public, embeddable, short, labelled GTA 6, not a trailer/leak/reaction. Rejects are stored as
//             `skipped` so they are never checked again; the rest are queued as `fetched`.
//   process — oldest queued first, through processVideo (Gemini → Claude → draft), within per-run and daily caps.
import { and, asc, eq, gte, inArray, isNotNull, lt, or, sql } from "drizzle-orm";
import { schema } from "@leonida/db";
import type { Db } from "../db";
import { queriesForRun, searchQueries as defaultQueries, type SearchQuery } from "../search-queries";
import { fetchVideos, searchVideos, type VideoMeta } from "../sources/youtube";
import { mentionsGta6, processVideo, MAX_DURATION_SEC, type Deps, type ProcessResult } from "./process-video";
import { addUsage, upsertSource } from "./save";

const { sources, topics, apiUsage } = schema;

export type DiscoverLimits = {
  /** Generic queries per run. */
  queries: number;
  /** Topics searched per run. */
  topics: number;
  /** Videos sent to Gemini/Claude per run. */
  maxVideos: number;
  /** Videos sent to Gemini/Claude per UTC day, across runs. */
  dailyVideos: number;
  /** Stop searching once today's YouTube usage would pass this (the default project quota is 10 000). */
  youtubeDailyBudget: number;
  /** Generic queries only look at uploads from the last N days. */
  days: number;
};

export const defaultLimits: DiscoverLimits = { queries: 4, topics: 3, maxVideos: 10, dailyVideos: 30, youtubeDailyBudget: 8000, days: 7 };

export type DiscoverOptions = {
  limits?: Partial<DiscoverLimits>;
  /** Search and filter only: nothing is written except quota usage, no LLM calls. */
  dryRun?: boolean;
  /** Skip searching, only work through the queue. */
  queueOnly?: boolean;
  queries?: SearchQuery[];
  now?: Date;
};

export type DiscoverReport = {
  searches: number;
  found: number;
  fresh: number;
  queued: number;
  rejected: { id: string; title: string; reason: string }[];
  processed: { id: string; title: string; result: ProcessResult | { kind: "error"; reason: string } }[];
  stoppedBecause: string | null;
  quotaUsedToday: number;
};

const SEARCH_COST = 100;
const MAX_CONSECUTIVE_ERRORS = 3;

/** Titles that are about the game, not a guide inside it. */
const NOT_A_GUIDE = /\b(trailer|leak(s|ed)?|reaction|reacts?|release date|countdown|pre-?order|rumou?rs?|news|ps5 pro|price)\b|трейлер|слив|реакция|дата выхода|новости|zwiastun|przeciek/i;

/** Cheap metadata checks before spending Gemini/Claude on a video. Returns the reason to reject, or null. */
export function prefilter(v: VideoMeta): string | null {
  if (!v.isPublic) return "not public";
  if (!v.embeddable) return "embedding disabled";
  if (v.durationSec > MAX_DURATION_SEC) return `too long (${v.durationSec}s)`;
  if (!mentionsGta6(v)) return "not labelled GTA 6 in title/description/tags";
  if (NOT_A_GUIDE.test(v.title)) return "title looks like news/trailer/reaction, not a guide";
  return null;
}

const utcDay = (d: Date) => d.toISOString().slice(0, 10);

async function youtubeUsedToday(db: Db, now: Date) {
  const [row] = await db.select({ units: apiUsage.units }).from(apiUsage).where(and(eq(apiUsage.day, utcDay(now)), eq(apiUsage.api, "youtube")));
  return row?.units ?? 0;
}

/** Videos that reached Gemini today (analysed, or failed on the way). */
async function processedToday(db: Db, now: Date) {
  const start = new Date(`${utcDay(now)}T00:00:00Z`);
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(sources)
    .where(and(gte(sources.fetchedAt, start), or(isNotNull(sources.analysis), eq(sources.stage, "failed"))));
  return row?.n ?? 0;
}

/** Topics due for a search: never searched, or found nothing a week ago or more. */
async function topicsDue(db: Db, n: number, now: Date) {
  if (n <= 0) return [];
  const weekAgo = new Date(now.getTime() - 7 * 86400_000);
  return db.select({ id: topics.id, title: topics.title, aliases: topics.aliases }).from(topics)
    .where(or(eq(topics.status, "new"), and(eq(topics.status, "no_video"), lt(topics.lastSearchedAt, weekAgo))))
    .orderBy(sql`${topics.lastSearchedAt} asc nulls first`, asc(topics.id)).limit(n);
}

/** covered = a guide came out of it; no_video = nothing usable and nothing left in the queue; else keep searching. */
async function settleTopics(db: Db) {
  await db.execute(sql`
    update topics t set status = case
      when exists (select 1 from sources s where s.topic_id = t.id and s.stage = 'generated') then 'covered'::topic_status
      when exists (select 1 from sources s where s.topic_id = t.id and s.stage = 'fetched') then 'searching'::topic_status
      else 'no_video'::topic_status end
    where t.status = 'searching'`);
}

export async function discover(deps: Deps, opts: DiscoverOptions = {}): Promise<DiscoverReport> {
  const log = deps.log ?? (() => {});
  const lim = { ...defaultLimits, ...opts.limits };
  const now = opts.now ?? new Date();
  const db = deps.db;
  const report: DiscoverReport = { searches: 0, found: 0, fresh: 0, queued: 0, rejected: [], processed: [], stoppedBecause: null, quotaUsedToday: 0 };

  // ---------- search ----------
  if (!opts.queueOnly) {
    type Job = { label: string; q: string; topicId: number | null; search: Parameters<typeof searchVideos>[2] };
    const jobs: Job[] = queriesForRun(opts.queries ?? defaultQueries, lim.queries, now).map((q) => ({
      label: `"${q.q}"`, q: q.q, topicId: null,
      search: { language: q.language, order: "date", publishedAfter: new Date(now.getTime() - lim.days * 86400_000), maxResults: 25 },
    }));
    for (const t of await topicsDue(db, lim.topics, now)) {
      const q = t.aliases.en?.[0] ?? `gta 6 ${t.title}`;
      jobs.push({ label: `topic #${t.id} "${t.title}"`, q, topicId: t.id, search: { language: "en", order: "relevance", maxResults: 10 } });
    }

    const topicOf = new Map<string, number>();
    for (const job of jobs) {
      if ((await youtubeUsedToday(db, now)) + SEARCH_COST > lim.youtubeDailyBudget) {
        report.stoppedBecause = `YouTube daily budget (${lim.youtubeDailyBudget} units) reached — searches resume tomorrow`;
        break;
      }
      const ids = await searchVideos(job.q, deps.youtubeKey, job.search, deps.fetch);
      await addUsage(db, "youtube", SEARCH_COST);
      report.searches++;
      log(`search ${job.label}: ${ids.length} videos`);
      // A video found by a topic search is linked to that topic (−1 = generic search).
      for (const id of ids) if (job.topicId !== null || !topicOf.has(id)) topicOf.set(id, job.topicId ?? -1);
      if (job.topicId !== null && !opts.dryRun) {
        await db.update(topics).set({ status: "searching", lastSearchedAt: now }).where(eq(topics.id, job.topicId));
      }
    }

    // ---------- dedupe ----------
    const allIds = [...topicOf.keys()];
    report.found = allIds.length;
    const known = new Set<string>();
    for (let i = 0; i < allIds.length; i += 500) {
      const rows = await db.select({ id: sources.externalId }).from(sources)
        .where(and(eq(sources.platform, "youtube"), inArray(sources.externalId, allIds.slice(i, i + 500))));
      rows.forEach((r) => known.add(r.id));
    }
    const fresh = allIds.filter((id) => !known.has(id));
    report.fresh = fresh.length;

    // ---------- filter ----------
    for (let i = 0; i < fresh.length; i += 50) {
      const batch = fresh.slice(i, i + 50);
      const metas = await fetchVideos(batch, deps.youtubeKey, deps.fetch);
      await addUsage(db, "youtube", 1);
      for (const v of metas) {
        const reason = prefilter(v);
        const tid = topicOf.get(v.externalId);
        const topicId = tid !== undefined && tid >= 0 ? tid : null;
        if (reason) {
          report.rejected.push({ id: v.externalId, title: v.title, reason });
          if (!opts.dryRun) await upsertSource(db, v, { stage: "skipped", error: `prefilter: ${reason}`, processedAt: now, topicId });
        } else {
          report.queued++;
          if (!opts.dryRun) await upsertSource(db, v, { stage: "fetched", topicId });
          else report.processed.push({ id: v.externalId, title: v.title, result: { kind: "unavailable", reason: "dry run — would be processed" } });
        }
      }
    }
    log(`${report.found} found, ${report.fresh} new, ${report.queued} passed the filter, ${report.rejected.length} rejected`);
  }

  // ---------- process ----------
  if (!opts.dryRun) {
    const doneToday = await processedToday(db, now);
    const room = Math.max(0, Math.min(lim.maxVideos, lim.dailyVideos - doneToday));
    if (room === 0 && !report.stoppedBecause) report.stoppedBecause = `daily cap of ${lim.dailyVideos} videos reached — the queue continues tomorrow`;
    const queue = room === 0 ? [] : await db.select({ id: sources.externalId, title: sources.title }).from(sources)
      .where(and(eq(sources.platform, "youtube"), eq(sources.stage, "fetched"))).orderBy(asc(sources.fetchedAt)).limit(room);

    let errorsInRow = 0;
    for (const item of queue) {
      log(`\n▶ ${item.title ?? item.id} (https://youtu.be/${item.id})`);
      try {
        const result = await processVideo(item.id, deps);
        if (result.kind === "unavailable") {
          // Went private/deleted since it was queued — park it so it does not block the queue.
          await db.update(sources).set({ stage: "skipped", error: result.reason, processedAt: now })
            .where(and(eq(sources.platform, "youtube"), eq(sources.externalId, item.id)));
        }
        report.processed.push({ id: item.id, title: item.title ?? item.id, result });
        errorsInRow = 0;
      } catch (e) {
        const reason = e instanceof Error ? e.message : String(e);
        log(`  ✗ ${reason}`);
        report.processed.push({ id: item.id, title: item.title ?? item.id, result: { kind: "error", reason } });
        if (++errorsInRow >= MAX_CONSECUTIVE_ERRORS) {
          report.stoppedBecause = `${MAX_CONSECUTIVE_ERRORS} failures in a row (API key, quota or outage?) — stopped early`;
          break;
        }
      }
    }
    await settleTopics(db);
  }

  report.quotaUsedToday = await youtubeUsedToday(db, now);
  return report;
}

/** Markdown summary (console and the GitHub Actions run page). */
export function formatReport(r: DiscoverReport, opts: { siteUrl?: string; dryRun?: boolean } = {}): string {
  const lines: string[] = [];
  const link = (id: string) => `https://youtu.be/${id}`;
  lines.push(`## Worker run${opts.dryRun ? " (dry run)" : ""}`);
  lines.push(`Searches: ${r.searches} · videos found: ${r.found} · new: ${r.fresh} · passed filter: ${r.queued} · rejected: ${r.rejected.length} · YouTube quota used today: ${r.quotaUsedToday}`);
  if (r.stoppedBecause) lines.push(`\n> ⚠️ ${r.stoppedBecause}`);
  const by = (k: string) => r.processed.filter((p) => p.result.kind === k);
  const created = by("created");
  if (created.length) {
    lines.push(`\n### New drafts (${created.length}) — review in /admin`);
    for (const p of created) if (p.result.kind === "created") lines.push(`- ${p.result.slug} ← [${p.title}](${link(p.id)})`);
  }
  const merged = by("merged");
  if (merged.length) {
    lines.push(`\n### Added as extra source (${merged.length})`);
    for (const p of merged) if (p.result.kind === "merged") lines.push(`- ${p.result.slug} ← [${p.title}](${link(p.id)})`);
  }
  const skipped = [...by("skipped"), ...by("unavailable"), ...by("already-done")];
  if (skipped.length) {
    lines.push(`\n### ${opts.dryRun ? "Would be processed" : "Skipped by Gemini/Claude"} (${skipped.length})`);
    for (const p of skipped) lines.push(`- [${p.title}](${link(p.id)}) — ${"reason" in p.result ? p.result.reason : p.result.kind}`);
  }
  const errors = by("error");
  if (errors.length) {
    lines.push(`\n### Errors (${errors.length}) — will be retried with \`--video <id> --force\``);
    for (const p of errors) lines.push(`- [${p.title}](${link(p.id)}) — ${"reason" in p.result ? p.result.reason.slice(0, 200) : ""}`);
  }
  if (r.rejected.length) {
    lines.push(`\n<details><summary>Rejected by the metadata filter (${r.rejected.length})</summary>\n`);
    for (const x of r.rejected) lines.push(`- [${x.title}](${link(x.id)}) — ${x.reason}`);
    lines.push("\n</details>");
  }
  return lines.join("\n");
}

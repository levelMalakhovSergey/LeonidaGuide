// Batch run against an in-memory Postgres with our migrations; YouTube search/videos, Gemini and Claude are fakes.
import { PGlite } from "@electric-sql/pglite";
import { schema } from "@leonida/db";
import { seed } from "@leonida/db/seed";
import type { GeneratedGuide, VideoAnalysis } from "@leonida/shared";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "../src/db";
import { discover, formatReport, prefilter } from "../src/pipeline/discover";
import type { ClaudeLike } from "../src/pipeline/generate";
import type { Deps } from "../src/pipeline/process-video";
import { queriesForRun } from "../src/search-queries";
import type { VideoMeta } from "../src/sources/youtube";
import { importTopicsFromFinds, searchPhrase } from "../src/topics";

const pg = new PGlite();
const db = drizzle(pg, { schema }) as unknown as Db;
const { sources, topics, apiUsage, posts } = schema;

beforeAll(async () => {
  await pg.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT '{}'::jsonb $$;`);
  await migrate(drizzle(pg), { migrationsFolder: fileURLToPath(new URL("../../../packages/db/migrations", import.meta.url)) });
  await seed(drizzle(pg), []);
});

beforeEach(async () => {
  await pg.exec("TRUNCATE post_sources, post_translations, post_tags, posts, sources, topics, api_usage RESTART IDENTITY CASCADE");
});

// ---------- fakes ----------

/** YouTube ids are 11 characters. */
const yid = (s: string) => s.padEnd(11, "_");
type Vid = { id: string; title?: string; duration?: string; privacy?: string; tags?: string[] };
const item = (v: Vid) => ({
  id: v.id,
  snippet: {
    title: v.title ?? `Secret car location ${v.id} | GTA 6`, description: "", channelId: "UC1", channelTitle: "Tips",
    publishedAt: "2026-12-20T10:00:00Z", tags: v.tags ?? [], thumbnails: {},
  },
  contentDetails: { duration: v.duration ?? "PT40S" },
  status: { privacyStatus: v.privacy ?? "public", embeddable: true },
});

const analysis: VideoAnalysis = {
  gameEvidence: "Vice City signs", isGta6: true, isGuide: true, notGuideReason: null, bestFrameSec: 5, language: "en", summary: "Car location.",
  steps: [{ startSec: 1, action: "Drive to the docks" }], entities: { vehicles: ["Turbo Ruiner"], locations: [], items: [], characters: [] },
  onScreenText: [], confidence: 0.9,
};
let topicCounter = 0;
const guide = (): GeneratedGuide => {
  const t = (title: string) => ({ title, summary: "Where the car is.", steps: [{ text: "Drive to the docks.", videoSec: 1 }] });
  const n = ++topicCounter;
  return { relevant: true, reason: "ok", guide: { category: "vehicles", tags: ["car"], topicKey: `car-${n}`, placeId: null, translations: { ru: t(`Машина ${n}`), en: t(`Car spot ${n}`), pl: t(`Auto ${n}`) } } };
};

/** searches: query → ids; videos: everything videos.list knows. */
function fakeDeps(searches: Record<string, string[]>, videos: Vid[], o: { claudeFails?: boolean } = {}) {
  const byId = new Map(videos.map((v) => [v.id, v]));
  const calls = { search: [] as URLSearchParams[], videos: 0 };
  const fetch = vi.fn(async (url: string) => {
    const u = new URL(url);
    if (u.pathname.endsWith("/search")) {
      calls.search.push(u.searchParams);
      const ids = searches[u.searchParams.get("q")!] ?? [];
      return { ok: true, status: 200, json: async () => ({ items: ids.map((id) => ({ id: { videoId: id }, snippet: { title: id } })) }) };
    }
    calls.videos++;
    const ids = u.searchParams.get("id")!.split(",");
    return { ok: true, status: 200, json: async () => ({ items: ids.flatMap((id) => (byId.has(id) ? [item(byId.get(id)!)] : [])) }) };
  });
  const generateContent = vi.fn(async () => ({ text: JSON.stringify(analysis), usageMetadata: { totalTokenCount: 100 } }));
  const parse = vi.fn(async () => {
    if (o.claudeFails) throw new Error("401 invalid x-api-key");
    return { parsed_output: guide(), stop_reason: "end_turn", usage: { input_tokens: 10, output_tokens: 10 } };
  });
  const d: Deps = {
    db, youtubeKey: "yt", models: { gemini: "g", claude: "c" }, fetch,
    gemini: { models: { generateContent } },
    claude: { messages: { parse } } as unknown as ClaudeLike,
    retry: { sleep: async () => {}, attempts: 1 },
  };
  return { d, calls, generateContent, parse };
}

const q = (s: string) => ({ q: s, language: "en" as const });
const now = new Date("2026-12-24T12:00:00Z");

// ---------- tests ----------

describe("prefilter", () => {
  const meta = (over: Partial<VideoMeta>): VideoMeta => ({
    platform: "youtube", externalId: "x", url: "", authorName: "", authorUrl: "", title: "Free car GTA 6", description: "", thumbnailUrl: null,
    durationSec: 40, publishedAt: now, tags: [], isPublic: true, embeddable: true, raw: {}, ...over,
  });
  it("passes a labelled short guide", () => expect(prefilter(meta({}))).toBeNull());
  it("rejects unlabelled, long, private and news videos", () => {
    expect(prefilter(meta({ title: "Free car GTA 5" }))).toMatch(/not labelled/);
    expect(prefilter(meta({ durationSec: 900 }))).toMatch(/too long/);
    expect(prefilter(meta({ isPublic: false }))).toMatch(/not public/);
    expect(prefilter(meta({ title: "GTA 6 trailer 3 reaction" }))).toMatch(/news/);
    expect(prefilter(meta({ title: "GTA 6 новый трейлер" }))).toMatch(/news/);
  });
});

describe("query rotation", () => {
  it("moves the window every 12 hours and wraps around", () => {
    const all = ["a", "b", "c", "d", "e"].map(q);
    const a = queriesForRun(all, 2, new Date("2026-12-24T01:00:00Z")).map((x) => x.q);
    const b = queriesForRun(all, 2, new Date("2026-12-24T13:00:00Z")).map((x) => x.q);
    expect(a).toHaveLength(2);
    expect(b).not.toEqual(a);
    expect(queriesForRun(all, 9, now)).toHaveLength(5);
  });
});

describe("discover", () => {
  it("searches, filters cheaply, processes only what passes, and never rechecks a video", async () => {
    const { d, calls, generateContent } = fakeDeps(
      { "gta 6 cars": [yid("v1"), yid("v2"), yid("v3"), yid("v4")] },
      [{ id: yid("v1") }, { id: yid("v2"), title: "GTA 5 car glitch" }, { id: yid("v3"), title: "GTA 6 trailer reaction" }, { id: yid("v4") }],
    );
    const r = await discover(d, { queries: [q("gta 6 cars")], limits: { queries: 1, topics: 0 }, now });
    expect(r).toMatchObject({ searches: 1, found: 4, fresh: 4, queued: 2 });
    expect(r.rejected.map((x) => x.id).sort()).toEqual([yid("v2"), yid("v3")]);
    expect(r.processed.map((p) => p.result.kind)).toEqual(["created", "created"]);
    expect(generateContent).toHaveBeenCalledTimes(2); // rejected videos never reach Gemini
    expect(calls.search[0]!.get("videoDuration")).toBe("short");
    expect(calls.search[0]!.get("publishedAfter")).toBe("2026-12-17T12:00:00Z");

    const [usage] = await db.select().from(apiUsage).where(eq(apiUsage.api, "youtube"));
    expect(usage!.units).toBe(100 + 1 + 2); // one search, one batched videos.list, one videos.list per processed video

    // Second run finds the same videos: nothing new to check or process.
    const again = await discover(d, { queries: [q("gta 6 cars")], limits: { queries: 1, topics: 0 }, now });
    expect(again).toMatchObject({ found: 4, fresh: 0, queued: 0, processed: [] });
    expect(generateContent).toHaveBeenCalledTimes(2);
  });

  it("respects the per-run and daily caps and keeps the rest queued", async () => {
    const ids = [yid("a1"), yid("a2"), yid("a3"), yid("a4"), yid("a5")];
    const { d } = fakeDeps({ s: ids }, ids.map((id) => ({ id })));
    const first = await discover(d, { queries: [q("s")], limits: { queries: 1, topics: 0, maxVideos: 2, dailyVideos: 3 }, now });
    expect(first.processed).toHaveLength(2);
    const second = await discover(d, { queueOnly: true, limits: { maxVideos: 2, dailyVideos: 3 }, now });
    expect(second.processed).toHaveLength(1); // daily cap: 3
    const third = await discover(d, { queueOnly: true, limits: { maxVideos: 2, dailyVideos: 3 }, now });
    expect(third.processed).toHaveLength(0);
    expect(third.stoppedBecause).toMatch(/daily cap/);
    const queued = await db.select().from(sources).where(eq(sources.stage, "fetched"));
    expect(queued).toHaveLength(2);
  });

  it("stops searching at the YouTube budget", async () => {
    const { d, calls } = fakeDeps({}, []);
    await db.insert(apiUsage).values({ day: "2026-12-24", api: "youtube", units: 7950 });
    const r = await discover(d, { queries: [q("a"), q("b")], limits: { queries: 2, topics: 0, youtubeDailyBudget: 8000 }, now });
    expect(calls.search).toHaveLength(0);
    expect(r.stoppedBecause).toMatch(/budget/);
  });

  it("stops after three failures in a row and reports them", async () => {
    const ids = [yid("e1"), yid("e2"), yid("e3"), yid("e4")];
    const { d } = fakeDeps({ s: ids }, ids.map((id) => ({ id })), { claudeFails: true });
    const r = await discover(d, { queries: [q("s")], limits: { queries: 1, topics: 0 }, now });
    expect(r.processed.map((p) => p.result.kind)).toEqual(["error", "error", "error"]);
    expect(r.stoppedBecause).toMatch(/failures in a row/);
    expect(formatReport(r)).toContain("Errors (3)");
  });

  it("dry run writes nothing and calls no model", async () => {
    const { d, generateContent } = fakeDeps({ s: [yid("d1")] }, [{ id: yid("d1") }]);
    const r = await discover(d, { dryRun: true, queries: [q("s")], limits: { queries: 1, topics: 0 }, now });
    expect(r.queued).toBe(1);
    expect(generateContent).not.toHaveBeenCalled();
    expect(await db.select().from(sources)).toHaveLength(0);
    expect(formatReport(r, { dryRun: true })).toContain("Would be processed");
  });
});

describe("topics", () => {
  it("imports the map finds once and builds search phrases", async () => {
    expect(searchPhrase("Skunk Ape (Bigfoot)")).toBe("gta 6 Skunk Ape Bigfoot");
    const n = await importTopicsFromFinds(db);
    expect(n).toBeGreaterThan(30);
    expect(await importTopicsFromFinds(db)).toBe(0);
  });

  it("links videos to the topic that found them and settles its status", async () => {
    const [t1] = await db.insert(topics).values({ title: "Turbo Ruiner", aliases: { en: ["gta 6 turbo ruiner"] } }).returning();
    const [t2] = await db.insert(topics).values({ title: "Nothing here", aliases: { en: ["gta 6 nothing"] } }).returning();
    const { d, calls } = fakeDeps({ "gta 6 turbo ruiner": [yid("t1")], "gta 6 nothing": [] }, [{ id: yid("t1") }]);
    await discover(d, { queries: [], limits: { queries: 0, topics: 5 }, now });
    expect(calls.search.map((s) => s.get("order"))).toEqual(["relevance", "relevance"]);
    const rows = await db.select().from(topics).orderBy(topics.id);
    expect(rows.map((r) => r.status)).toEqual(["covered", "no_video"]);
    const [src] = await db.select().from(sources);
    expect(src!.topicId).toBe(t1!.id);
    expect(await db.select().from(posts)).toHaveLength(1);

    // A topic with no video is not searched again within a week.
    calls.search.length = 0;
    await discover(d, { queries: [], limits: { queries: 0, topics: 5 }, now: new Date("2026-12-26T12:00:00Z") });
    expect(calls.search).toHaveLength(0);
    expect(t2).toBeDefined();
  });
});

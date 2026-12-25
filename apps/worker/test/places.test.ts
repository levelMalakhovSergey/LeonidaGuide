// Auto-placing a guide's map point: gazetteer matching and the draft point saved with the post.
import { PGlite } from "@electric-sql/pglite";
import { schema } from "@leonida/db";
import { seed } from "@leonida/db/seed";
import type { GeneratedGuide, VideoAnalysis } from "@leonida/shared";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { Db } from "../src/db";
import type { ClaudeLike } from "../src/pipeline/generate";
import { processVideo, type Deps } from "../src/pipeline/process-video";
import { buildGazetteer, findPlaceCandidates, loadGazetteer, normalize } from "../src/places";

const pg = new PGlite();
const db = drizzle(pg, { schema }) as unknown as Db;
const { mapLocations } = schema;

beforeAll(async () => {
  await pg.exec(`CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE SCHEMA auth;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$ SELECT '{}'::jsonb $$;`);
  await migrate(drizzle(pg), { migrationsFolder: fileURLToPath(new URL("../../../packages/db/migrations", import.meta.url)) });
  await seed(drizzle(pg), []);
});

const analysis = (over: Partial<VideoAnalysis> = {}): VideoAnalysis => ({
  gameEvidence: "Vice City signs", isGta6: true, isGuide: true, notGuideReason: null, bestFrameSec: 5, language: "en",
  summary: "A free Pegassi Vitello in a villa garage.",
  steps: [{ startSec: 1, action: "Drive to Flamingo Parkway in Waning Sands" }, { startSec: 6, action: "Hop the fence and take the car" }],
  entities: { vehicles: ["Pegassi Vitello"], locations: ["Waning Sands", "Flamingo Pkwy"], items: [], characters: [] },
  onScreenText: [], confidence: 0.9, ...over,
});

const gaz = buildGazetteer(
  [
    ["L1", "hotels", "vice-city", 1400, 2800, "Vice Regal", "Washington Beach, Vice Beach", "", 0, ""],
    ["L2", "services", "ambrosia", -200, 4000, "", "Waning Sands", "", 0, ""],
    ["L3", "services", "ambrosia", -100, 4100, "Fence", "Waning Sands", "", 0, ""],
    ["L4", "services", "ambrosia", -300, 4200, "", "Flamingo Pkwy, Waning Sands", "", 0, ""],
  ],
  [{ id: "car-vitello", x: 120, y: 3661, r: 400, region: "ambrosia", title: { en: "Pegassi Vitello / Vacca", ru: "Pegassi Vitello / Vacca", pl: "Pegassi Vitello / Vacca" } }],
);

describe("gazetteer", () => {
  it("normalises abbreviations, case and punctuation", () => {
    expect(normalize("NW 9th St.")).toBe("northwest 9th street");
    expect(normalize("Flamingo Pkwy")).toBe(normalize("flamingo parkway"));
    expect(normalize("Vice-Dale")).toBe("vice dale");
  });

  it("finds known objects and areas, most specific first, and ignores generic words in the narration", () => {
    const c = findPlaceCandidates(gaz, analysis());
    expect(c.map((x) => x.id)).toEqual(["find:car-vitello", "area:flamingo-parkway", "area:waning-sands"]);
    expect(c.find((x) => x.name === "Fence")).toBeUndefined(); // "hop the fence" is not the landmark "Fence"
    expect(c[0]).toMatchObject({ x: 120, y: 3661, radiusM: 400, region: "ambrosia" });
  });

  it("returns nothing when no known place is mentioned", () => {
    expect(findPlaceCandidates(gaz, analysis({ summary: "Earn money fast", steps: [{ startSec: 0, action: "Sell cars" }], entities: { vehicles: [], locations: [], items: [], characters: [] } }))).toEqual([]);
  });

  it("loads the real repo data", () => {
    const real = loadGazetteer();
    expect(real.filter((e) => e.kind === "find").length).toBeGreaterThan(30);
    expect(real.some((e) => e.id === "area:waning-sands")).toBe(true);
    expect(findPlaceCandidates(real, analysis())[0]!.id).toBe("find:car-vitello");
  });
});

// ---------- end to end ----------

const yt = (id: string) => ({ items: [{
  id, snippet: { title: "Free supercar GTA 6", description: "", channelId: "UC1", channelTitle: "Tips", publishedAt: "2026-12-20T10:00:00Z", tags: [], thumbnails: {} },
  contentDetails: { duration: "PT40S" }, status: { privacyStatus: "public", embeddable: true },
}] });

const guide = (topicKey: string, placeId: string | null): GeneratedGuide => {
  const t = (title: string) => ({ title, summary: "A free supercar in a villa garage.", steps: [{ text: "Go to Waning Sands.", videoSec: 1 }] });
  return { relevant: true, reason: "ok", guide: { category: "vehicles", tags: [], topicKey, placeId, translations: { ru: t(`Машина ${topicKey}`), en: t(`Car ${topicKey}`), pl: t(`Auto ${topicKey}`) } } };
};

function deps(g: GeneratedGuide) {
  const parse = vi.fn(async (_req: { messages: { content: string }[] }) => ({ parsed_output: g, stop_reason: "end_turn", usage: { input_tokens: 1, output_tokens: 1 } }));
  const d: Deps = {
    db, youtubeKey: "yt", models: { gemini: "g", claude: "c" }, gazetteer: gaz,
    fetch: async (url) => ({ ok: true, status: 200, json: async () => yt(new URL(url).searchParams.get("id")!) }),
    gemini: { models: { generateContent: async () => ({ text: JSON.stringify(analysis()), usageMetadata: { totalTokenCount: 1 } }) } },
    claude: { messages: { parse } } as unknown as ClaudeLike,
  };
  return { d, parse };
}

describe("auto-placed map point", () => {
  it("offers the candidates to Claude and saves the chosen one as a draft point", async () => {
    const { d, parse } = deps(guide("vitello", "find:car-vitello"));
    const r = await processVideo("PLACEPLACE1", d);
    expect(r).toMatchObject({ kind: "created", point: "Pegassi Vitello / Vacca (find)" });
    expect(parse.mock.calls[0]![0].messages[0]!.content).toContain('"id": "find:car-vitello"');
    if (r.kind !== "created") throw new Error();
    const [p] = await db.select().from(mapLocations).where(eq(mapLocations.postId, r.postId));
    expect(p).toMatchObject({ id: `p-${r.postId}`, type: "vehicles", x: 120, y: 3661, radiusM: 400, region: "ambrosia", status: "draft", autoPlaced: "Pegassi Vitello / Vacca (find)" });
    expect(p!.title).toMatchObject({ en: "Car vitello" });
  });

  it("ignores an id that was not offered", async () => {
    const { d } = deps(guide("made-up", "place:L999"));
    const r = await processVideo("PLACEPLACE2", d);
    if (r.kind !== "created") throw new Error(r.kind);
    expect(r).not.toHaveProperty("point");
    expect(await db.select().from(mapLocations).where(eq(mapLocations.postId, r.postId))).toHaveLength(0);
  });

  it("adds a point to a merged post that has none, and never moves an existing one", async () => {
    const first = await processVideo("PLACEPLACE3", deps(guide("no-point-yet", null)).d);
    if (first.kind !== "created") throw new Error();
    const merged = await processVideo("PLACEPLACE4", deps(guide("no-point-yet", "area:waning-sands")).d);
    expect(merged).toMatchObject({ kind: "merged", point: "Waning Sands (area)" });
    const again = await processVideo("PLACEPLACE5", deps(guide("no-point-yet", "find:car-vitello")).d);
    expect(again).not.toHaveProperty("point");
    const pts = await db.select().from(mapLocations).where(eq(mapLocations.postId, first.postId));
    expect(pts).toHaveLength(1);
    expect(pts[0]!.autoPlaced).toBe("Waning Sands (area)");
  });
});

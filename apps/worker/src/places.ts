// Gazetteer for auto-placing a guide's map point: in-game names → game coordinates.
// Sources (files in the repo): gtadb landmarks (apps/web/lib/places.json, CC BY 4.0) — named places and the
// areas/streets they sit in — and our map finds (apps/web/lib/finds.json).
// The video model reports place names; we look them up here, Claude picks the one where the guide's object is.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { VideoAnalysis } from "@leonida/shared";

export type PlaceKind = "place" | "find" | "area";

export type GazetteerEntry = {
  /** Stable key Claude answers with, e.g. "place:L123", "find:skunk-ape", "area:waning-sands". */
  id: string;
  name: string;
  kind: PlaceKind;
  x: number;
  y: number;
  /** How far the real spot may be from (x, y), in game meters. */
  radiusM: number;
  region: string | null;
  /** Normalised names to match against. */
  keys: string[];
};

export type PlaceCandidate = Omit<GazetteerEntry, "keys"> & { matched: string };

const libDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/lib");

const ABBR: Record<string, string> = {
  st: "street", dr: "drive", ave: "avenue", av: "avenue", blvd: "boulevard", rd: "road", pkwy: "parkway", hwy: "highway",
  ln: "lane", cir: "circle", ct: "court", ter: "terrace",
  ne: "northeast", nw: "northwest", se: "southeast", sw: "southwest", mt: "mount",
};

/** "NW 9th St." → "northwest 9th street"; "Vice-Dale" → "vice dale"; diacritics dropped. */
export function normalize(s: string): string {
  return s.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
    .replace(/[^a-z0-9а-яё]+/g, " ").trim().split(/\s+/)
    .filter((w) => w && w !== "the")
    .map((w) => ABBR[w] ?? w).join(" ");
}

/** Names too generic to place anything by. */
const GENERIC = new Set(["beach", "marina", "airport", "downtown", "port", "park", "hotel", "motel", "bank", "gas station", "garage",
  "house", "mansion", "island", "lake", "bridge", "highway", "street", "road", "docks", "pier", "store", "shop", "club", "bar",
  "fence", "parking lot", "parking", "gas", "church", "school", "hospital", "police station", "fire station", "warehouse", "farm",
  "vice city", "leonida", "leonida keys", "grassrivers", "port gellhorn", "ambrosia", "mount kalaga"]);
const usable = (k: string) => k.length >= 4 && !GENERIC.has(k);

type PlaceRow = [id: string, type: string, region: string, x: number, y: number, name: string, area: string, real: string, interior: number, kind: string];
type FindRow = { id: string; x: number; y: number; r?: number; region?: string; title: { ru: string; en: string; pl: string } };

const slug = (s: string) => normalize(s).replace(/ /g, "-");

/** Builds the gazetteer from the repo files (or the given rows, for tests). */
export function buildGazetteer(places: PlaceRow[], finds: FindRow[]): GazetteerEntry[] {
  const out: GazetteerEntry[] = [];

  for (const [id, , region, x, y, name] of places) {
    const k = normalize(name);
    if (name && usable(k)) out.push({ id: `place:${id}`, name, kind: "place", x, y, radiusM: 120, region, keys: [k] });
  }

  // Areas and streets: every comma-separated part of a landmark's area ("Shore Dr, Ocean Beach") — placed at the centre of
  // its landmarks, with a radius that covers most of them. Too spread out (a whole county) → not useful for a point.
  const areas = new Map<string, { name: string; pts: [number, number][]; regions: string[] }>();
  for (const [, , region, x, y, , area] of places) {
    for (const part of area.split(",").map((p) => p.trim()).filter(Boolean)) {
      const k = normalize(part);
      if (!usable(k)) continue;
      const a = areas.get(k) ?? { name: part, pts: [], regions: [] };
      a.pts.push([x, y]); a.regions.push(region);
      areas.set(k, a);
    }
  }
  for (const [k, a] of areas) {
    const cx = a.pts.reduce((s, p) => s + p[0], 0) / a.pts.length;
    const cy = a.pts.reduce((s, p) => s + p[1], 0) / a.pts.length;
    const d = a.pts.map(([x, y]) => Math.hypot(x - cx, y - cy)).sort((p, q) => p - q);
    const spread = d[Math.floor(d.length * 0.8)] ?? 0;
    if (spread > 1500) continue;
    const region = mostCommon(a.regions);
    out.push({ id: `area:${slug(a.name)}`, name: a.name, kind: "area", x: Math.round(cx), y: Math.round(cy), radiusM: Math.max(250, Math.round(spread / 50) * 50 + 150), region, keys: [k] });
  }

  for (const f of finds) {
    // "Skunk Ape (Bigfoot)" and "Pegassi Vitello / Vacca" → every name variant is a key.
    const names = [f.title.en, f.title.ru, f.title.pl].flatMap((t) => [t, ...t.split(/[()/]/)]);
    const keys = [...new Set(names.map(normalize).filter(usable))];
    if (keys.length) out.push({ id: `find:${f.id}`, name: f.title.en, kind: "find", x: f.x, y: f.y, radiusM: f.r ?? 200, region: f.region ?? null, keys });
  }
  return out;
}

function mostCommon(xs: string[]): string | null {
  const c = new Map<string, number>();
  for (const x of xs) c.set(x, (c.get(x) ?? 0) + 1);
  return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

let cached: GazetteerEntry[] | null = null;
export function loadGazetteer(): GazetteerEntry[] {
  cached ??= buildGazetteer(
    JSON.parse(readFileSync(path.join(libDir, "places.json"), "utf8")) as PlaceRow[],
    JSON.parse(readFileSync(path.join(libDir, "finds.json"), "utf8")) as FindRow[],
  );
  return cached;
}

const has = (hay: string, needle: string) => ` ${hay} `.includes(` ${needle} `);
const KIND_RANK: Record<PlaceKind, number> = { find: 0, place: 1, area: 2 };

/** Places the video mentions, most specific first (finds and landmarks before areas), at most `limit`.
 *  A name counts when it is among the places/objects the video model listed or on screen; in the narration
 *  (steps, summary) only multi-word names count — "fence" in "hop the fence" is not the landmark "Fence". */
export function findPlaceCandidates(gaz: GazetteerEntry[], a: VideoAnalysis, limit = 10): PlaceCandidate[] {
  const named = [...a.entities.locations, ...a.entities.vehicles, ...a.entities.items, ...a.entities.characters, ...a.onScreenText]
    .map(normalize).filter(Boolean);
  const prose = [...a.steps.map((s) => s.action), a.summary].map(normalize).filter(Boolean);

  const hits: (PlaceCandidate & { inList: boolean })[] = [];
  for (const e of gaz) {
    const inList = e.keys.find((k) => named.some((t) => has(t, k)));
    const inProse = inList ? undefined : e.keys.find((k) => k.includes(" ") && prose.some((t) => has(t, k)));
    const matched = inList ?? inProse;
    if (!matched) continue;
    const { keys: _keys, ...rest } = e;
    hits.push({ ...rest, matched, inList: !!inList });
  }
  return hits
    .sort((p, q) => KIND_RANK[p.kind] - KIND_RANK[q.kind] || Number(q.inList) - Number(p.inList) || p.radiusM - q.radiusM)
    .slice(0, limit)
    .map(({ inList: _inList, ...c }) => c);
}

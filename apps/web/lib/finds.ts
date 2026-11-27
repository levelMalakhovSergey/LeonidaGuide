// Curated finds (secrets, rare cars, unique loot, robberies, meteorites) researched from public guides.
// Descriptions are our own words; every find keeps its sources. Positions are approximate (see `find.r`).
// Regenerate with: python3 scripts/finds/build_finds.py
import raw from "./finds.json";
import type { L, MapPoint, MapPointType } from "./data";
import type { RegionSlug } from "./regions";

type Row = {
  id: string; type: MapPointType; region: RegionSlug; x: number; y: number; r: number;
  status: "confirmed" | "reported"; sources: string[]; title: L; text: L;
};

export const finds: MapPoint[] = (raw as unknown as Row[]).map((f) => ({
  id: `f-${f.id}`, type: f.type, region: f.region, x: f.x, y: f.y, title: f.title,
  find: { text: f.text, status: f.status, sources: f.sources, r: f.r },
}));

export const sourceHost = (url: string) => new URL(url).hostname.replace(/^www\./, "");

// Places of Leonida from gtadb.org — "GTA VI Landmarks Data (CC BY 4.0) — https://map.gtadb.org".
// Regenerate with: python3 scripts/gtadb/import_landmarks.py <gtadb repo>/map/data/6/landmarks.json
// Kept out of lib/data.ts so the ~70 KB list is only bundled where the map needs it.
import raw from "./places.json";
import { mapPointTypes, type L, type MapPoint, type PlaceType } from "./data";
import type { RegionSlug } from "./regions";

type Row = [id: string, type: PlaceType, region: RegionSlug, x: number, y: number, name: string, area: string, real: string, interior: 0 | 1, kind: string];

const typeName = Object.fromEntries(mapPointTypes.map((m) => [m.type, m.name])) as Record<PlaceType, L>;

export const places: MapPoint[] = (raw as unknown as Row[]).map(([id, type, region, x, y, name, area, real, interior, kind]) => ({
  id: `g-${id}`,
  type, region, x, y,
  // In-game names are proper nouns — same in every language. Unnamed places show their area (the popup shows the type).
  title: name ? { ru: name, en: name, pl: name } : area ? { ru: area, en: area, pl: area } : typeName[type],
  gtadb: { id, area, real, interior: interior === 1, named: !!name, kind },
}));

export const gtadbUrl = (id: string) => `https://map.gtadb.org/#VI,${id}`;

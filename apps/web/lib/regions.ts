import geo from "./regions-geo.json";
import type { L } from "./data";

// Regions of Leonida. Outlines are approximate: built from the gtadb.org reverse geocoder
// (county + locality on an 800 m grid) and the coastline of the gtadb "day" map tiles (CC BY 4.0).
// Rebuild with scripts/regions/build_regions_raster.py; fine-tune by hand in /map?debug=1.

export type RegionSlug = "vice-city" | "leonida-keys" | "grassrivers" | "port-gellhorn" | "ambrosia" | "mount-kalaga";

export type Region = {
  slug: RegionSlug;
  name: L;
  color: string;
  /** Label anchor, game meters. */
  label: [number, number];
  /** Outer rings in game meters [x, y]. */
  polygons: [number, number][][];
};

type Geo = Record<RegionSlug, { label: [number, number]; polygons: [number, number][][] }>;
const g = geo as unknown as Geo;

const meta: { slug: RegionSlug; name: L; color: string }[] = [
  { slug: "vice-city", color: "#ff3f8e", name: { ru: "Vice City", en: "Vice City", pl: "Vice City" } },
  { slug: "leonida-keys", color: "#2fe3e0", name: { ru: "Leonida Keys", en: "Leonida Keys", pl: "Leonida Keys" } },
  { slug: "grassrivers", color: "#5cf29a", name: { ru: "Grassrivers", en: "Grassrivers", pl: "Grassrivers" } },
  { slug: "port-gellhorn", color: "#ff8a3d", name: { ru: "Port Gellhorn", en: "Port Gellhorn", pl: "Port Gellhorn" } },
  { slug: "ambrosia", color: "#ffd166", name: { ru: "Ambrosia", en: "Ambrosia", pl: "Ambrosia" } },
  { slug: "mount-kalaga", color: "#b48cff", name: { ru: "Mount Kalaga", en: "Mount Kalaga", pl: "Mount Kalaga" } },
];

export const regions: Region[] = meta.map((m) => ({ ...m, ...g[m.slug] }));
export const regionBySlug = (slug: string | null | undefined) => regions.find((r) => r.slug === slug);

/** Region that contains a point (game meters); the nearest region by label when it falls outside every outline. */
export function regionAt(x: number, y: number): RegionSlug {
  const inside = (ring: [number, number][]) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i]!, [xj, yj] = ring[j]!;
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  const hit = regions.find((r) => r.polygons.some(inside));
  if (hit) return hit.slug;
  return regions.reduce((best, r) => (Math.hypot(r.label[0] - x, r.label[1] - y) < Math.hypot(best.label[0] - x, best.label[1] - y) ? r : best)).slug;
}

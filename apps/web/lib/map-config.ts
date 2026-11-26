// Map of Leonida.
//
// Tiles: "day" layer of the GTA VI map by GTADB.ORG and contributors, CC BY 4.0
// (https://map.gtadb.org, license: https://github.com/rolux/gtadb.org/blob/main/LICENSE-DATA).
// Stored in public/map/tiles/day/{z}/{z},{y},{x}.jpg, zoom 0–4 (deeper zooms are upscaled).
//
// Coordinates everywhere in the app are GTA VI game coordinates in meters, the same system gtadb uses:
// x grows east, y grows north, origin at the map centre. The full tile world is 32 768 m wide;
// at zoom 0 it is 1024 px, so 1 Leaflet unit (zoom-0 pixel) = 32 m.

export const MAP = {
  tiles: "/map/tiles/day/{z}/{z},{y},{x}.jpg",
  maxNativeZoom: 4,
  maxZoom: 5, // native tiles go to 4; one extra level of upscale stays sharp enough
  minZoom: -1,
  /** Colour of the open sea in the tiles — used as map background and for missing tiles. */
  sea: "#2f90b0",
  /** Leonida extent in game meters (west, south, east, north) — keeps panning near the land. */
  extent: [-12000, -10500, 5000, 11500] as const,
  attribution: 'Map, regions &amp; places: <a href="https://map.gtadb.org" target="_blank" rel="noopener noreferrer">GTA VI Map Tiles &amp; Landmarks Data — GTADB.ORG</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0</a>)',
};

const WORLD_HALF = 16384; // meters
const METERS_PER_UNIT = 32;

/** Game meters -> Leaflet CRS.Simple [lat, lng]. */
export function gameToLatLng(x: number, y: number): [number, number] {
  return [-(WORLD_HALF - y) / METERS_PER_UNIT, (x + WORLD_HALF) / METERS_PER_UNIT];
}

/** Leaflet [lat, lng] -> game meters. */
export function latLngToGame(lat: number, lng: number): { x: number; y: number } {
  return { x: lng * METERS_PER_UNIT - WORLD_HALF, y: WORLD_HALF + lat * METERS_PER_UNIT };
}

/** Same projection as a fraction (0–1) of a box given in game meters — for static previews. */
export function gameToBoxFraction(x: number, y: number, box: readonly [number, number, number, number]) {
  const [w, s, e, n] = box;
  return { left: (x - w) / (e - w), top: (n - y) / (n - s) };
}

/** Static preview image on the home page (cropped from the same tiles). */
export const PREVIEW = { src: "/map/leonida-preview.jpg", box: [-12000, -10500, 5000, 11500] as const };

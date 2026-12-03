// Site content from Supabase (published guides and map points), with the demo guides from data.ts as a fallback.
// Server-only: runs at build / revalidation time with the publishable key, so RLS returns only published rows.
import "server-only";
import { createClient } from "@supabase/supabase-js";
import { cache } from "react";
import { GUIDE_SELECT, guideRow, toGuide, toMapPoints } from "./content-map";
import { guides as demoGuides, type Guide, type MapPoint, type MapPointType } from "./data";

/** How often (seconds) a page re-reads the database after it was built. */
export const REVALIDATE_SECONDS = 60;

/** Demo guides stay on the site until DEMO_CONTENT=0 (set it once there are enough real guides). */
const showDemo = () => process.env.DEMO_CONTENT !== "0";

function db() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false },
    global: { fetch: (input, init) => fetch(input, { ...init, next: { revalidate: REVALIDATE_SECONDS } }) },
  });
}

/** Published guides from Supabase (newest first), then demo guides whose slugs are not taken. */
export const getGuides = cache(async (): Promise<Guide[]> => {
  let live: Guide[] = [];
  const sb = db();
  if (sb) {
    const { data, error } = await sb.from("posts").select(GUIDE_SELECT).eq("status", "published").order("published_at", { ascending: false });
    if (error) console.error("[content] guides:", error.message);
    else live = guideRow.array().parse(data).flatMap((r) => toGuide(r) ?? []);
  }
  if (!showDemo()) return live;
  const taken = new Set(live.map((g) => g.slug));
  return [...live, ...demoGuides.filter((g) => !taken.has(g.slug))];
});

export async function getGuide(slug: string) {
  return (await getGuides()).find((g) => g.slug === slug);
}

// ---------- map ----------

/** Published map points from the database (set by the admin on a guide), each linking to its guide. */
export const getMapLocations = cache(async (types: readonly MapPointType[]): Promise<MapPoint[]> => {
  const sb = db();
  if (!sb) return [];
  const { data, error } = await sb.from("map_locations").select("id, type, x, y, radius_m, title, text, posts(slug, status)").eq("status", "published");
  if (error) { console.error("[content] map:", error.message); return []; }
  return toMapPoints(data, types);
});

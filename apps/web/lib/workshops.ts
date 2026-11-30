import type { L } from "./data";

/** What each specialised workshop does, keyed by gtadb landmark id (e.g. "L123").
 *  Fill in from guides / own play-through; a workshop without an entry shows an empty state. */
export const workshops: Record<string, { text?: L; mods: L[] }> = {};

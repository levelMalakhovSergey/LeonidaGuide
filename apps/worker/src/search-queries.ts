// Generic searches for fresh GTA 6 guide Shorts. Each run takes a few of them in rotation (search.list = 100 quota units).
// Edit freely: queries are cheap to change, the daily quota is the limit.
export type SearchQuery = { q: string; language: "en" | "ru" | "pl" };

export const searchQueries: SearchQuery[] = [
  { q: "gta 6 how to get", language: "en" },
  { q: "gta 6 secret location", language: "en" },
  { q: "gta 6 easter egg", language: "en" },
  { q: "gta 6 money glitch", language: "en" },
  { q: "gta 6 rare car location", language: "en" },
  { q: "gta 6 hidden weapon location", language: "en" },
  { q: "gta 6 tips and tricks", language: "en" },
  { q: "#gta6tips", language: "en" },
  { q: "gta 6 как получить", language: "ru" },
  { q: "gta 6 секретное место", language: "ru" },
  { q: "gta 6 пасхалка", language: "ru" },
  { q: "gta 6 jak zdobyć", language: "pl" },
  { q: "gta 6 sekret", language: "pl" },
];

/** The queries for this run: a window that moves every 12 hours, so two daily runs cover the whole list over a few days. */
export function queriesForRun(all: SearchQuery[], count: number, now = new Date()): SearchQuery[] {
  if (all.length === 0 || count <= 0) return [];
  const n = Math.min(count, all.length);
  const slot = Math.floor(now.getTime() / (12 * 3600_000));
  const start = (slot * n) % all.length;
  return Array.from({ length: n }, (_, i) => all[(start + i) % all.length]!);
}

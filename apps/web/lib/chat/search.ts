// Tiny keyword search over everything the site can point to: published guides, finds and places with pages.
// The chat calls it through a tool, so the model only recommends things that really exist on the site.
import type { Locale } from "@leonida/shared";
import { categories, mapPointTypes, t, type Guide, type L, type MapPoint } from "../data";
import { regions } from "../regions";

export type SearchItem = { id: string; kind: "guide" | "map"; url: string; title: L; summary: L; tags: string[] };
export type SearchHit = { kind: SearchItem["kind"]; url: string; title: string; summary: string };

const fold = (s: string) => s.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l");
const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter((w) => w.length > 1);
const allLocales = (v: L) => [v.ru, v.en, v.pl].join(" ");

export function guideItems(guides: Guide[]): SearchItem[] {
  return guides.map((g) => {
    const cat = categories.find((c) => c.slug === g.category);
    return {
      id: `guide:${g.slug}`, kind: "guide", url: `/guide/${g.slug}`, title: g.title, summary: g.summary,
      tags: cat ? [cat.slug, ...Object.values(cat.name), ...Object.values(cat.blurb)] : [g.category],
    };
  });
}

/** Map points that have something to read: our finds (own text) and places with a page. */
export function pointItems(points: MapPoint[], hrefOf: (p: MapPoint) => string | null): SearchItem[] {
  return points.flatMap((p) => {
    const href = p.href ?? hrefOf(p);
    if (!href || !(p.find || p.text || p.gtadb?.named)) return [];
    const type = mapPointTypes.find((m) => m.type === p.type);
    const region = regions.find((r) => r.slug === p.region);
    const summary = p.find?.text ?? p.text ?? { ru: p.gtadb?.area ?? "", en: p.gtadb?.area ?? "", pl: p.gtadb?.area ?? "" };
    return [{
      id: `map:${p.id}`, kind: "map", url: href, title: p.title, summary,
      tags: [p.type, ...(type ? Object.values(type.name) : []), ...(region ? Object.values(region.name) : []), p.gtadb?.real ?? ""],
    }];
  });
}

/** Best matches for a query in any of the three languages; title words count most. */
export function search(items: SearchItem[], query: string, locale: Locale, opts: { kind?: SearchItem["kind"]; limit?: number } = {}): SearchHit[] {
  const q = [...new Set(words(query))];
  if (!q.length) return [];
  const scored = items
    .filter((it) => !opts.kind || it.kind === opts.kind)
    .map((it) => {
      const title = words(allLocales(it.title)), body = words(allLocales(it.summary)), tags = words(it.tags.join(" "));
      // match from the start of a word, so "ape" finds "ape" but not "Cape" or "landscape"
      const has = (ws: string[], stem: string) => ws.some((x) => x.startsWith(stem));
      let score = 0;
      for (const w of q) {
        // crude stemming: "машины" → "маши" matches "машина", "cars" → "car"
        const stem = w.length > 5 ? w.slice(0, -2) : w.length > 3 ? w.slice(0, -1) : w;
        if (has(title, stem)) score += 3;
        if (has(tags, stem)) score += 2;
        if (has(body, stem)) score += 1;
      }
      return { it, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (a.it.kind === "guide" ? -1 : 1));
  return scored.slice(0, opts.limit ?? 6).map(({ it }) => ({
    kind: it.kind, url: `/${locale}${it.url}`, title: t(it.title, locale), summary: t(it.summary, locale).slice(0, 240),
  }));
}

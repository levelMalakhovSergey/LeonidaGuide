import { describe, expect, it } from "vitest";
import { guideRow, toGuide, toMapPoints } from "@/lib/content-map";

const tr = (locale: string, title: string) => ({
  locale, title, summary: `${title} summary`,
  steps: [{ text: `${locale} step 1`, videoSec: 3 }, { text: `${locale} step 2` }],
});
const row = {
  slug: "superbike-near-belville", published_at: "2026-12-03T10:00:00Z", created_at: "2026-12-02T22:28:00Z",
  categories: { slug: "vehicles" },
  post_translations: [tr("ru", "Мотоцикл у Belville"), tr("en", "Superbike near Belville"), tr("pl", "Motocykl przy Belville")],
  post_sources: [
    { is_primary: false, sources: { platform: "youtube", external_id: "BBBBBBBBBBB", url: "u2", author_name: "Second", author_url: null, thumbnail_url: null, analysis: null } },
    { is_primary: true, sources: { platform: "youtube", external_id: "Kj3lT8nBf40", url: "u1", author_name: "Leonida Tips", author_url: null, thumbnail_url: "t.jpg", analysis: { bestFrameSec: 7, other: 1 } } },
  ],
  map_locations: [{ id: "p-1" }],
};

describe("toGuide", () => {
  it("maps a published post to the site's guide shape", () => {
    const g = toGuide(guideRow.parse(row))!;
    expect(g.title).toEqual({ ru: "Мотоцикл у Belville", en: "Superbike near Belville", pl: "Motocykl przy Belville" });
    expect(g.steps[1]).toEqual({ ru: "ru step 2", en: "en step 2", pl: "pl step 2" });
    expect(g.stepSec).toEqual([3, null]);
    expect(g.bestFrameSec).toBe(7);
    expect(g.sources.map((s) => s.videoId)).toEqual(["Kj3lT8nBf40", "BBBBBBBBBBB"]); // primary first
    expect(g.mapPoint).toBe("p-1");
    expect(g.publishedAt).toBe("2026-12-03");
    expect(g.difficulty).toBeUndefined();
  });

  it("skips posts without a category or any video", () => {
    expect(toGuide(guideRow.parse({ ...row, categories: null }))).toBeNull();
    expect(toGuide(guideRow.parse({ ...row, post_sources: [] }))).toBeNull();
  });
});

describe("toMapPoints", () => {
  const loc = { id: "p-1", type: "vehicles", x: -1400, y: 2900, radius_m: null, title: { ru: "Мотоцикл", en: "Superbike", pl: "Motocykl" }, text: { ru: "Во дворе", en: "In a yard", pl: "Na podwórku" }, posts: { slug: "superbike-near-belville", status: "published" } };

  it("links a point to its guide and finds its region", () => {
    const [p] = toMapPoints([loc], ["vehicles"]);
    expect(p).toMatchObject({ id: "p-1", href: "/guide/superbike-near-belville", text: { en: "In a yard" } });
    expect(p!.region).toBeTruthy();
    expect(p!.find).toBeUndefined();
  });

  it("shows an accuracy circle when a radius is set, and drops unknown types", () => {
    const [p] = toMapPoints([{ ...loc, radius_m: 300 }], ["vehicles"]);
    expect(p!.find?.r).toBe(300);
    expect(toMapPoints([{ ...loc, type: "ufo" }], ["vehicles"])).toEqual([]);
  });
});

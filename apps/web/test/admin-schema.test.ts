import { describe, expect, it } from "vitest";
import { fmtSec as fmt } from "@/lib/time";
import { fmtSec, postFormSchema, postRowSchema, queueRowSchema, toForm } from "@/lib/admin/schema";

const tr = (locale: string, title: string) => ({ locale, title, summary: "A superbike parked in a yard.", steps: [{ text: "Ride to Belville.", videoSec: 2 }, { text: "Climb the fence." }] });
const row = {
  id: "p1", slug: "h2r-belville", status: "draft", created_at: "2026-12-02T22:28:00Z", category_id: 2, topic_key: "h2r", cover_image_url: null, published_at: null,
  post_translations: [tr("ru", "Мотоцикл у Belville"), tr("en", "Superbike near Belville"), tr("pl", "Motocykl przy Belville")],
  post_sources: [{ is_primary: true, sources: { url: "u", external_id: "Kj3lT8nBf40", platform: "youtube", author_name: "A", author_url: null, title: "t", description: null, analysis: { summary: "s", confidence: 0.7, unknownField: 1 } } }],
};

describe("admin schemas", () => {
  it("turns a post from the database into an editable form, keeping step timestamps", () => {
    const f = toForm(postRowSchema.parse(row));
    expect(f.slug).toBe("h2r-belville");
    expect(f.translations.ru.steps).toEqual([{ text: "Ride to Belville.", videoSec: 2 }, { text: "Climb the fence." }]);
    expect(postFormSchema.safeParse(f).success).toBe(true);
  });

  it("tolerates a broken Gemini report instead of failing the whole page", () => {
    const bad = { ...row, post_sources: [{ ...row.post_sources[0]!, sources: { ...row.post_sources[0]!.sources, analysis: { confidence: "high" } } }] };
    expect(postRowSchema.parse(bad).post_sources[0]!.sources!.analysis).toBeNull();
  });

  it("accepts to-one relations as an object or a one-item array", () => {
    const base = { id: "p1", slug: "s", status: "draft", created_at: "x", cover_image_url: null, post_translations: [], post_sources: [] };
    expect(queueRowSchema.parse({ ...base, categories: { slug: "vehicles" } }).categories?.slug).toBe("vehicles");
    expect(queueRowSchema.parse({ ...base, categories: [{ slug: "money" }] }).categories?.slug).toBe("money");
  });

  it("rejects an empty step, a missing language and a bad slug before saving", () => {
    const f = toForm(postRowSchema.parse(row));
    expect(postFormSchema.safeParse({ ...f, translations: { ...f.translations, pl: { ...f.translations.pl, steps: [{ text: "" }] } } }).success).toBe(false);
    expect(postFormSchema.safeParse({ ...f, translations: { ru: f.translations.ru, en: f.translations.en } }).success).toBe(false);
    expect(postFormSchema.safeParse({ ...f, slug: "Bad Slug" }).success).toBe(false);
  });

  it("formats seconds as m:ss", () => {
    expect(fmtSec(65)).toBe("1:05");
    expect(fmtSec(9)).toBe("0:09");
  });
});

describe("video moments", () => {
  it("formats the jump-to label", () => {
    expect(fmt(42)).toBe("0:42");
    expect(fmt(125.9)).toBe("2:05");
  });
});

import { describe, expect, it } from "vitest";
import { categories, categorySlugs, generatedGuideSchema, locales, slugify, videoAnalysisSchema } from "../src";

const t = (title: string) => ({ title, summary: "Where to find it and how to take it.", steps: [{ text: "Drive to the villa.", videoSec: 3 }] });
const guide = (over: object = {}) => ({ relevant: true, reason: "clear guide", guide: {
  category: "vehicles", tags: ["pegassi", "free-car"], topicKey: "free-pegassi-vitello", placeId: null,
  translations: { ru: t("Бесплатная Vitello"), en: t("Free Vitello"), pl: t("Darmowa Vitello") }, ...over } });

describe("generatedGuideSchema", () => {
  it("accepts a relevant guide with all three locales", () => {
    expect(generatedGuideSchema.safeParse(guide()).success).toBe(true);
  });

  it("rejects a guide missing a locale", () => {
    expect(generatedGuideSchema.safeParse(guide({ translations: { ru: t("Тест"), en: t("Test") } })).success).toBe(false);
  });

  it("rejects an unknown category and badly formed tags", () => {
    expect(generatedGuideSchema.safeParse(guide({ category: "cheats" })).success).toBe(false);
    expect(generatedGuideSchema.safeParse(guide({ tags: ["Free Car"] })).success).toBe(false);
  });

  it("accepts an irrelevant verdict without a guide, but not a relevant one without it", () => {
    expect(generatedGuideSchema.safeParse({ relevant: false, reason: "GTA V footage", guide: null }).success).toBe(true);
    expect(generatedGuideSchema.safeParse({ relevant: true, reason: "ok", guide: null }).success).toBe(false);
  });
});

describe("slugify", () => {
  it("makes ASCII kebab-case", () => {
    expect(slugify("Gold Pegassi Vitello")).toBe("gold-pegassi-vitello");
    expect(slugify("Café & Bär's Łódź")).toBe("cafe-and-bars-lodz");
  });
});

describe("videoAnalysisSchema", () => {
  it("parses a typical analysis", () => {
    const r = videoAnalysisSchema.safeParse({
      gameEvidence: "Vice City signs", isGta6: true, isGuide: true, notGuideReason: null, bestFrameSec: 4, language: "en", summary: "Shows where the Vitello is parked.",
      steps: [{ startSec: 0, action: "Go to Waning Sands." }],
      entities: { vehicles: ["Pegassi Vitello"], locations: ["Waning Sands"], items: [], characters: [] },
      onScreenText: ["FREE SUPERCAR"], confidence: 0.8,
    });
    expect(r.success).toBe(true);
  });
});

describe("constants", () => {
  it("has the 9 categories with names in every locale", () => {
    expect(categorySlugs).toHaveLength(9);
    for (const c of categories) for (const l of locales) expect(c.name[l]).toBeTruthy();
  });
});

// A Gemini call that never answers (dropped connection) must become a retryable error, not a silent exit.
import type { VideoAnalysis } from "@leonida/shared";
import { describe, expect, it, vi } from "vitest";
import { analyzeVideo, type GeminiLike } from "../src/pipeline/analyze";
import { isTemporary, TimeoutError, withTimeout } from "../src/retry";
import type { VideoMeta } from "../src/sources/youtube";

const video = { url: "https://www.youtube.com/watch?v=abcdefghijk", title: "t", authorName: "a", description: "" } as VideoMeta;
const analysis: VideoAnalysis = {
  gameEvidence: "", isGta6: true, isGuide: true, notGuideReason: null, bestFrameSec: null, language: "en", summary: "s",
  steps: [], entities: { vehicles: [], locations: [], items: [], characters: [] }, onScreenText: [], confidence: 1,
};

describe("withTimeout", () => {
  it("passes a result through and rejects a promise that never settles", async () => {
    await expect(withTimeout(Promise.resolve(1), 50, "x")).resolves.toBe(1);
    const err = await withTimeout(new Promise(() => {}), 20, "Gemini m").catch((e: unknown) => e);
    expect(err).toBeInstanceOf(TimeoutError);
    expect(isTemporary(err)).toBe(true);
    expect(String(err)).toContain("Gemini m did not answer");
  });

  it("retries a hung Gemini call and succeeds on the next attempt", async () => {
    let n = 0;
    const generateContent = vi.fn(() => (++n === 1
      ? new Promise<never>(() => {}) // first call hangs forever
      : Promise.resolve({ text: JSON.stringify(analysis), usageMetadata: { totalTokenCount: 5 } })));
    const log = vi.fn();
    const r = await analyzeVideo({ models: { generateContent } } as unknown as GeminiLike, "m", video, { timeoutMs: 20, sleep: async () => {}, log });
    expect(r.analysis.summary).toBe("s");
    expect(generateContent).toHaveBeenCalledTimes(2);
    expect(log.mock.calls[0]![0]).toContain("did not answer");
  });
});

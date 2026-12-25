// Step "enrich": Gemini watches the public YouTube video by URL (no download) and returns a structured report.
import { z } from "zod";
import { videoAnalysisSchema, type VideoAnalysis } from "@leonida/shared";
import { loadPrompt, PROMPTS } from "../prompts";
import { errorStatus, isTemporary, withRetry, withTimeout, type RetryOpts } from "../retry";
import type { VideoMeta } from "../sources/youtube";

/** The part of the @google/genai client we use (lets tests pass a fake). */
export type GeminiLike = {
  models: {
    generateContent(req: {
      model: string;
      contents: Array<{ role: "user"; parts: Array<{ fileData: { fileUri: string; mimeType?: string } } | { text: string }> }>;
      config: { responseMimeType: string; responseJsonSchema: unknown; temperature: number };
    }): Promise<{ text?: string | undefined; usageMetadata?: { totalTokenCount?: number } | undefined }>;
  };
};

const jsonSchema = (() => {
  const { $schema: _, ...rest } = z.toJSONSchema(videoAnalysisSchema) as Record<string, unknown>;
  return rest;
})();

/** `models` is a comma-separated list: the first is preferred, the rest are fallbacks when it stays overloaded. */
/** How long one Gemini call may take (watching a Short usually takes 20–90 s). */
const TIMEOUT_MS = (Number(process.env.GEMINI_TIMEOUT_SEC) || 240) * 1000;

export async function analyzeVideo(gemini: GeminiLike, models: string, video: VideoMeta, retry: RetryOpts & { log?: (m: string) => void; timeoutMs?: number } = {}) {
  const timeoutMs = retry.timeoutMs ?? TIMEOUT_MS;
  const list = models.split(",").map((m) => m.trim()).filter(Boolean);
  for (const [i, model] of list.entries()) {
    try {
      const r = await withRetry(() => withTimeout(analyzeWith(gemini, model, video), timeoutMs, `Gemini ${model}`), {
        ...retry,
        onRetry: (e, ms) => retry.log?.(`   ${errorStatus(e) === 504 && e instanceof Error ? e.message : `Gemini ${model} busy (${errorStatus(e)})`}, retrying in ${Math.round(ms / 1000)}s…`),
      });
      return { ...r, model };
    } catch (e) {
      const next = list[i + 1];
      if (!next || !(isTemporary(e) || errorStatus(e) === 404)) throw e;
      retry.log?.(`   Gemini ${model} unavailable (${errorStatus(e)}), switching to ${next}`);
    }
  }
  throw new Error("No Gemini model configured (GEMINI_MODEL)");
}

async function analyzeWith(gemini: GeminiLike, model: string, video: VideoMeta) {
  const res = await gemini.models.generateContent({
    model,
    contents: [{
      role: "user",
      parts: [
        { fileData: { fileUri: video.url } },
        { text: loadPrompt(PROMPTS.analyze, { title: video.title, channel: video.authorName, description: video.description.slice(0, 800).replace(/\s+/g, " ") || "(none)" }) },
      ],
    }],
    config: { responseMimeType: "application/json", responseJsonSchema: jsonSchema, temperature: 0.2 },
  });
  if (!res.text) throw new Error("Gemini returned an empty response");
  let data: unknown;
  try { data = JSON.parse(res.text); } catch { throw new Error(`Gemini returned invalid JSON: ${res.text.slice(0, 200)}`); }
  const analysis: VideoAnalysis = videoAnalysisSchema.parse(data);
  return { analysis, tokens: res.usageMetadata?.totalTokenCount ?? 0 };
}

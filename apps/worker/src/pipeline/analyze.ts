// Step "enrich": Gemini watches the public YouTube video by URL (no download) and returns a structured report.
import { z } from "zod";
import { videoAnalysisSchema, type VideoAnalysis } from "@leonida/shared";
import { loadPrompt, PROMPTS } from "../prompts";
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

export async function analyzeVideo(gemini: GeminiLike, model: string, video: VideoMeta) {
  const res = await gemini.models.generateContent({
    model,
    contents: [{
      role: "user",
      parts: [
        { fileData: { fileUri: video.url } },
        { text: loadPrompt(PROMPTS.analyze, { title: video.title, channel: video.authorName }) },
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

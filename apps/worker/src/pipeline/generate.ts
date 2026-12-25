// Step "generate": Claude turns the video report into a guide in ru/en/pl, using structured outputs
// (the reply is guaranteed to match the schema) and then our own Zod check on top.
import type Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { generatedGuideSchema, type GeneratedGuide, type VideoAnalysis } from "@leonida/shared";
import { loadPrompt, PROMPTS } from "../prompts";
import type { PlaceCandidate } from "../places";
import type { VideoMeta } from "../sources/youtube";

export type ClaudeLike = Pick<Anthropic, "messages">;

const esc = (s: string) => s.replace(/</g, "&lt;");

export async function generateGuide(claude: ClaudeLike, model: string, video: VideoMeta, analysis: VideoAnalysis, candidates: PlaceCandidate[] = []) {
  const meta = {
    title: video.title, channel: video.authorName, durationSec: video.durationSec,
    description: video.description.slice(0, 1500), tags: video.tags.slice(0, 20),
  };
  const places = candidates.map(({ id, name, kind, radiusM }) => ({ id, name, kind, radiusM }));
  const msg = await claude.messages.parse({
    model,
    max_tokens: 4000,
    system: loadPrompt(PROMPTS.generate),
    messages: [{
      role: "user",
      content: `<video_metadata>\n${esc(JSON.stringify(meta, null, 2))}\n</video_metadata>\n\n<video_report>\n${esc(JSON.stringify(analysis, null, 2))}\n</video_report>\n\n<place_candidates>\n${esc(JSON.stringify(places, null, 2))}\n</place_candidates>\n\nWrite the verdict and, if relevant, the guide.`,
    }],
    output_config: { format: zodOutputFormat(generatedGuideSchema) },
  });
  if (msg.stop_reason === "max_tokens") throw new Error("Claude ran out of tokens before finishing the guide");
  const guide: GeneratedGuide = generatedGuideSchema.parse(msg.parsed_output);
  // Only ids we offered count; anything else means "no point".
  const place = guide.guide?.placeId ? candidates.find((c) => c.id === guide.guide!.placeId) ?? null : null;
  if (guide.guide && guide.guide.placeId && !place) guide.guide.placeId = null;
  return { guide, place, tokens: msg.usage.input_tokens + msg.usage.output_tokens };
}

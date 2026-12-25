// One video end to end: YouTube metadata → Gemini report → Claude guide → draft in the DB.
import type { VideoAnalysis } from "@leonida/shared";
import type { Db } from "../db";
import { findPlaceCandidates, loadGazetteer, type GazetteerEntry } from "../places";
import { promptVersion } from "../prompts";
import { fetchVideo, parseVideoId, type FetchLike, type VideoMeta } from "../sources/youtube";
import { analyzeVideo, type GeminiLike } from "./analyze";
import { generateGuide, type ClaudeLike } from "./generate";
import { addUsage, findSource, saveResult, upsertSource, type SaveResult } from "./save";

export type Deps = {
  db: Db;
  gemini: GeminiLike;
  claude: ClaudeLike;
  youtubeKey: string;
  models: { gemini: string; claude: string };
  fetch?: FetchLike;
  log?: (msg: string) => void;
  /** Place names → coordinates for the guide's map point (defaults to the repo's gtadb places + finds). */
  gazetteer?: GazetteerEntry[];
  /** Override retry timing (tests). */
  retry?: { sleep?: (ms: number) => Promise<void>; attempts?: number };
};

export type ProcessResult =
  | SaveResult
  | { kind: "already-done"; sourceId: string }
  | { kind: "unavailable"; reason: string };

/** The uploader calls it GTA 6 / GTA VI in the title, description or tags. */
export function mentionsGta6(v: Pick<VideoMeta, "title" | "description" | "tags">): boolean {
  const re = /\b(gta\s*-?\s*(6|vi)|grand\s+theft\s+auto\s+(6|vi))\b|#gta6\b|#gtavi\b/i;
  return [v.title, v.description, ...v.tags].some((t) => re.test(t));
}

/** Longest video we analyse; Shorts are ≤ 3 min, a little slack for short regular uploads. */
export const MAX_DURATION_SEC = 8 * 60;

export async function processVideo(input: string, deps: Deps, opts: { force?: boolean } = {}): Promise<ProcessResult> {
  const log = deps.log ?? (() => {});
  const id = parseVideoId(input);
  if (!id) return { kind: "unavailable", reason: `Not a YouTube video link or id: ${input}` };

  const known = await findSource(deps.db, { platform: "youtube", externalId: id });
  if (known && known.stage !== "failed" && known.stage !== "fetched" && !opts.force) {
    log(`already processed (stage: ${known.stage}); use --force to redo`);
    return { kind: "already-done", sourceId: known.id };
  }

  log("1/4 YouTube metadata…");
  const video = await fetchVideo(id, deps.youtubeKey, deps.fetch);
  await addUsage(deps.db, "youtube", 1);
  if (!video) return { kind: "unavailable", reason: "Video not found (deleted or wrong id)" };
  if (!video.isPublic) return { kind: "unavailable", reason: "Video is not public — Gemini can only watch public videos" };
  if (!video.embeddable) return { kind: "unavailable", reason: "Video does not allow embedding, so it cannot be shown on the site" };
  if (video.durationSec > MAX_DURATION_SEC) return { kind: "unavailable", reason: `Video is ${video.durationSec}s long; the pipeline is for short guides` };

  let analysis: VideoAnalysis | undefined;
  try {
    log(`2/4 Gemini (${deps.models.gemini.split(",")[0]?.trim()}) watches the video…`);
    const a = await analyzeVideo(deps.gemini, deps.models.gemini, video, { log, ...deps.retry });
    if (a.model !== deps.models.gemini.split(",")[0]?.trim()) log(`   (analysed with fallback ${a.model})`);
    analysis = a.analysis;
    await addUsage(deps.db, "gemini", a.tokens);

    // Gemini may not know GTA VI well yet. If it doubts the game but the uploader clearly labels the video
    // as GTA 6, let Claude make the final call with all the evidence instead of dropping the video here.
    const labelled = mentionsGta6(video);
    const skip = !analysis.isGuide ? `Not a guide: ${analysis.notGuideReason ?? "no method or location to follow"}`
      : !analysis.isGta6 && !labelled ? `Not GTA VI gameplay: ${analysis.gameEvidence}`
      : null;
    if (skip) {
      log(`   Gemini: ${analysis.gameEvidence}`);
      return await saveResult(deps.db, video, analysis, { relevant: false, reason: skip.slice(0, 300), guide: null }, promptVersion);
    }
    if (!analysis.isGta6) log(`   Gemini is unsure it is GTA VI (${analysis.gameEvidence}); the video is labelled GTA 6, so Claude decides`);

    log(`3/4 Claude (${deps.models.claude}) writes the guide in ru/en/pl…`);
    const candidates = findPlaceCandidates(deps.gazetteer ?? loadGazetteer(), analysis);
    if (candidates.length) log(`   place candidates: ${candidates.map((c) => c.name).join(", ")}`);
    const g = await generateGuide(deps.claude, deps.models.claude, video, analysis, candidates);
    await addUsage(deps.db, "claude", g.tokens);
    if (g.place) log(`   map point: ${g.place.name} (${g.place.kind}, ±${g.place.radiusM} m)`);

    log("4/4 saving draft…");
    return await saveResult(deps.db, video, analysis, g.guide, promptVersion, g.place);
  } catch (e) {
    // Keep what we have so the run can be inspected and retried.
    await upsertSource(deps.db, video, { stage: "failed", error: String(e instanceof Error ? e.message : e).slice(0, 1000), analysis, promptVersion });
    throw e;
  }
}

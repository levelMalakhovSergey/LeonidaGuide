// One video end to end: YouTube metadata → Gemini report → Claude guide → draft in the DB.
import type { VideoAnalysis } from "@leonida/shared";
import type { Db } from "../db";
import { promptVersion } from "../prompts";
import { fetchVideo, parseVideoId, type FetchLike } from "../sources/youtube";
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
};

export type ProcessResult =
  | SaveResult
  | { kind: "already-done"; sourceId: string }
  | { kind: "unavailable"; reason: string };

/** Longest video we analyse; Shorts are ≤ 3 min, a little slack for short regular uploads. */
const MAX_DURATION_SEC = 8 * 60;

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
    log(`2/4 Gemini (${deps.models.gemini}) watches the video…`);
    const a = await analyzeVideo(deps.gemini, deps.models.gemini, video);
    analysis = a.analysis;
    await addUsage(deps.db, "gemini", a.tokens);

    if (!analysis.isGta6 || !analysis.isGuide) {
      const reason = !analysis.isGta6 ? "Not GTA VI gameplay" : "Not a guide (no method or location to follow)";
      log(`→ skipped: ${reason}`);
      return await saveResult(deps.db, video, analysis, { relevant: false, reason, guide: null }, promptVersion);
    }

    log(`3/4 Claude (${deps.models.claude}) writes the guide in ru/en/pl…`);
    const g = await generateGuide(deps.claude, deps.models.claude, video, analysis);
    await addUsage(deps.db, "claude", g.tokens);

    log("4/4 saving draft…");
    return await saveResult(deps.db, video, analysis, g.guide, promptVersion);
  } catch (e) {
    // Keep what we have so the run can be inspected and retried.
    await upsertSource(deps.db, video, { stage: "failed", error: String(e instanceof Error ? e.message : e).slice(0, 1000), analysis, promptVersion });
    throw e;
  }
}

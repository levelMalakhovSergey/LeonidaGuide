// Usage: pnpm worker:run --video <youtube url or id> [--force]
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { createDb } from "@leonida/db";
import { parseArgs } from "node:util";
import { models, requireEnv } from "./env";
import { processVideo } from "./pipeline/process-video";

const { values } = parseArgs({ options: { video: { type: "string" }, force: { type: "boolean", default: false } } });
if (!values.video) {
  console.error("Usage: pnpm worker:run --video <youtube url or id> [--force]");
  process.exit(1);
}

const db = createDb(requireEnv("DATABASE_URL"));
try {
  const result = await processVideo(values.video, {
    db,
    gemini: new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") }),
    // The SDK retries overloaded/rate-limited calls itself; allow a few more tries than the default 2.
    claude: new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY"), maxRetries: 4 }),
    youtubeKey: requireEnv("YOUTUBE_API_KEY"),
    models,
    log: (m) => console.log(m),
  }, { force: values.force });

  switch (result.kind) {
    case "created": console.log(`✓ new draft: /guide/${result.slug} (post ${result.postId}) — review it in /admin`); break;
    case "merged": console.log(`✓ added as an extra source to the existing post /guide/${result.slug}`); break;
    case "skipped": console.log(`– skipped: ${result.reason}`); console.log("  (to try again after a prompt change: add --force)"); break;
    case "already-done": console.log("– already processed"); break;
    case "unavailable": console.log(`✗ ${result.reason}`); process.exitCode = 2; break;
  }
} catch (e) {
  console.error("✗ failed:", e instanceof Error ? e.message : e);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}

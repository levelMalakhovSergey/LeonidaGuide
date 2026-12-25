// pnpm worker:run --video <youtube url or id> [--force]   one video end to end
// pnpm worker:run --discover [--dry-run] [--queue-only] [--max N]   batch: search YouTube → filter → process the queue
// pnpm worker:run --import-topics                              add topics from the map finds (apps/web/lib/finds.json)
// pnpm worker:run --add-topic "Bigfoot" [--query "gta 6 bigfoot location"]
// pnpm worker:run --topics                                     list topics and their status
import Anthropic from "@anthropic-ai/sdk";
import { GoogleGenAI } from "@google/genai";
import { createDb } from "@leonida/db";
import { appendFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import { models, numEnv, requireEnv } from "./env";
import { defaultLimits, discover, formatReport } from "./pipeline/discover";
import { processVideo, type Deps } from "./pipeline/process-video";
import { addTopic, importTopicsFromFinds, listTopics } from "./topics";

const { values } = parseArgs({
  options: {
    video: { type: "string" },
    force: { type: "boolean", default: false },
    discover: { type: "boolean", default: false },
    "dry-run": { type: "boolean", default: false },
    "queue-only": { type: "boolean", default: false },
    max: { type: "string" },
    "import-topics": { type: "boolean", default: false },
    "add-topic": { type: "string" },
    query: { type: "string" },
    topics: { type: "boolean", default: false },
  },
});

const usage = `Usage:
  pnpm worker:run --video <youtube url or id> [--force]
  pnpm worker:run --discover [--dry-run] [--queue-only] [--max N]
  pnpm worker:run --import-topics | --topics | --add-topic "<title>" [--query "<search phrase>"]`;

// Exit code 13 = Node gave up waiting on a promise nothing could settle (a dropped connection). Say so in plain words.
process.on("exit", (code) => {
  if (code === 13) console.error("✗ a request hung with no answer (network connection dropped?) — run the command again");
});

const db = createDb(requireEnv("DATABASE_URL"));

function pipelineDeps(): Deps {
  return {
    db,
    gemini: new GoogleGenAI({ apiKey: requireEnv("GEMINI_API_KEY") }),
    // The SDK retries overloaded/rate-limited calls itself; allow a few more tries than the default 2.
    claude: new Anthropic({ apiKey: requireEnv("ANTHROPIC_API_KEY"), maxRetries: 4 }),
    youtubeKey: requireEnv("YOUTUBE_API_KEY"),
    models,
    log: (m) => console.log(m),
  };
}

try {
  if (values.video) {
    const result = await processVideo(values.video, pipelineDeps(), { force: values.force });
    switch (result.kind) {
      case "created": console.log(`✓ new draft: /guide/${result.slug} (post ${result.postId}) — review it in /admin`); break;
      case "merged": console.log(`✓ added as an extra source to the existing post /guide/${result.slug}`); break;
      case "skipped": console.log(`– skipped: ${result.reason}`); console.log("  (to try again after a prompt change: add --force)"); break;
      case "already-done": console.log("– already processed"); break;
      case "unavailable": console.log(`✗ ${result.reason}`); process.exitCode = 2; break;
    }
  } else if (values.discover) {
    const dryRun = values["dry-run"];
    const maxVideos = values.max !== undefined ? Number(values.max) : numEnv("WORKER_MAX_VIDEOS", defaultLimits.maxVideos);
    const report = await discover(pipelineDeps(), {
      dryRun,
      queueOnly: values["queue-only"],
      limits: {
        maxVideos,
        dailyVideos: numEnv("WORKER_DAILY_VIDEOS", defaultLimits.dailyVideos),
        queries: numEnv("WORKER_QUERIES_PER_RUN", defaultLimits.queries),
        topics: numEnv("WORKER_TOPICS_PER_RUN", defaultLimits.topics),
        youtubeDailyBudget: numEnv("YOUTUBE_DAILY_BUDGET", defaultLimits.youtubeDailyBudget),
        days: numEnv("WORKER_SEARCH_DAYS", defaultLimits.days),
      },
    });
    const md = formatReport(report, { dryRun });
    console.log(`\n${md}`);
    if (process.env.GITHUB_STEP_SUMMARY) await appendFile(process.env.GITHUB_STEP_SUMMARY, `${md}\n`);
    // Fail the scheduled run (GitHub emails the repo owner) only when nothing worked at all.
    const errors = report.processed.filter((p) => p.result.kind === "error").length;
    if (errors > 0 && errors === report.processed.length) process.exitCode = 1;
  } else if (values["import-topics"]) {
    const n = await importTopicsFromFinds(db);
    console.log(`✓ ${n} new topics added (existing ones are kept as they are)`);
  } else if (values["add-topic"]) {
    const id = await addTopic(db, values["add-topic"], values.query);
    console.log(`✓ topic #${id} added — the next --discover run searches for it`);
  } else if (values.topics) {
    const rows = await listTopics(db);
    if (rows.length === 0) console.log("No topics yet. Run: pnpm worker:run --import-topics");
    for (const t of rows) console.log(`#${String(t.id).padEnd(4)} ${t.status.padEnd(9)} ${t.title}${t.lastSearchedAt ? `  (searched ${t.lastSearchedAt.toISOString().slice(0, 10)})` : ""}`);
  } else {
    console.error(usage);
    process.exitCode = 1;
  }
} catch (e) {
  // Drizzle wraps driver errors ("Failed query: …"); the real reason (auth, network, missing table) is in .cause.
  const chain: string[] = [];
  for (let c: unknown = e; c && chain.length < 5; c = c instanceof Error ? c.cause : undefined) {
    const code = typeof c === "object" && c !== null && "code" in c ? ` [${String((c as { code: unknown }).code)}]` : "";
    chain.push(`${c instanceof Error ? c.message.split("\nparams:")[0] : String(c)}${code}`);
  }
  console.error(`✗ failed: ${chain.join("\n  ← ")}`);
  process.exitCode = 1;
} finally {
  await db.$client.end();
}

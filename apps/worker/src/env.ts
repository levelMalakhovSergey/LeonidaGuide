// Loads the repo-root .env.local for local runs; in GitHub Actions the same names come from repository secrets.
import { config } from "dotenv";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
config({ path: [path.join(root, ".env.local"), path.join(root, ".env")], quiet: true });

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set. Add it to .env.local in the repo root (see .env.example).`);
  return v;
}

/** Optional numeric setting (run limits); falls back when unset or not a number. */
export function numEnv(name: string, fallback: number): number {
  const v = Number(process.env[name]);
  return process.env[name] && Number.isFinite(v) && v >= 0 ? v : fallback;
}

/** Model choices can be changed without code edits. GEMINI_MODEL may list fallbacks: "a,b". */
export const models = {
  gemini: process.env.GEMINI_MODEL || "gemini-3.8-flash,gemini-3.5-flash",
  claude: process.env.CLAUDE_MODEL || "claude-sonnet-5-5",
};

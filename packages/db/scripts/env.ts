// Loads the repo-root .env.local (and .env as a fallback) for CLI scripts.
import { config } from "dotenv";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
config({ path: [path.join(root, ".env.local"), path.join(root, ".env")], quiet: true });

export function requireEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set. Add it to .env.local in the repo root (see .env.example).`);
  return v;
}

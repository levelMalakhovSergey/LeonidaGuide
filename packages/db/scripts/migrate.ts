// Applies SQL migrations from ./migrations to DATABASE_URL. Safe to re-run: applied ones are skipped.
import { requireEnv } from "./env";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { fileURLToPath } from "node:url";

const client = postgres(requireEnv("DATABASE_URL"), { prepare: false, max: 1, onnotice: () => {} });
try {
  await migrate(drizzle(client), { migrationsFolder: fileURLToPath(new URL("../migrations", import.meta.url)) });
  console.log("✓ migrations applied");
} finally {
  await client.end();
}

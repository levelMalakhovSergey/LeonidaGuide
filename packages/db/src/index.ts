// Server-side database client. Never import this from client components: DATABASE_URL carries the DB password.
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

export { schema };
export type Db = ReturnType<typeof createDb>;

export function createDb(url = process.env.DATABASE_URL) {
  if (!url) throw new Error("DATABASE_URL is not set (see .env.example)");
  // prepare: false — required by Supabase's transaction pooler (port 6543).
  const client = postgres(url, { prepare: false, max: 5 });
  return drizzle(client, { schema, casing: undefined });
}

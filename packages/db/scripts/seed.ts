// Seeds categories (from @leonida/shared) and admin emails (ADMIN_EMAILS="a@x.com,b@y.com"). Idempotent.
import { requireEnv } from "./env";
import { createDb } from "../src";
import { seed } from "../src/seed";

const db = createDb(requireEnv("DATABASE_URL"));
const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
const r = await seed(db, admins);
console.log(`✓ ${r.categories} categories, ${r.admins} admin email(s)`);
if (!admins.length) console.log("  (no ADMIN_EMAILS set — nobody can open /admin yet)");
await db.$client.end();

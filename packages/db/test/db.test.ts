// Applies the real migrations to an in-memory Postgres (PGlite) with a tiny stand-in for Supabase's
// `auth` schema and roles, then checks seeding, search and the RLS rules.
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import { seed } from "../src/seed";

const pg = new PGlite();
const db = drizzle(pg);

/** Run SQL as a Supabase role, optionally with a signed-in user's email in the JWT. */
async function as<T>(role: "anon" | "authenticated", email: string | null, q: string): Promise<T[]> {
  const claims = JSON.stringify(email ? { email, role } : { role });
  const res = await pg.transaction(async (tx) => {
    await tx.query(`SELECT set_config('request.jwt.claims', $1, true)`, [claims]);
    await tx.query(`SET LOCAL ROLE ${role}`);
    return tx.query<T>(q);
  });
  return res.rows;
}

beforeAll(async () => {
  await pg.exec(`
    CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN;
    CREATE SCHEMA auth;
    CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS
      $$ SELECT coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated;
  `);
  await migrate(db, { migrationsFolder: fileURLToPath(new URL("../migrations", import.meta.url)) });
  // Supabase grants these by default on the public schema.
  await pg.exec(`
    GRANT USAGE ON SCHEMA public TO anon, authenticated;
    GRANT ALL ON ALL TABLES IN SCHEMA public TO anon, authenticated;
  `);
  await seed(db, ["boss@example.com"]);
  await pg.exec(`
    INSERT INTO posts (slug, category_id, status) VALUES
      ('free-vitello', (SELECT id FROM categories WHERE slug='vehicles'), 'published'),
      ('secret-draft', (SELECT id FROM categories WHERE slug='money'), 'draft');
    INSERT INTO post_translations (post_id, locale, title, summary)
      SELECT id, 'ru', 'Бесплатная машина Vitello', 'Где стоят суперкары' FROM posts WHERE slug='free-vitello';
    INSERT INTO post_translations (post_id, locale, title, summary)
      SELECT id, 'ru', 'Черновик про деньги', 'Не для всех' FROM posts WHERE slug='secret-draft';
  `);
});

describe("migrations + seed", () => {
  it("seeds 9 categories with names in 3 languages", async () => {
    const r = await pg.query<{ n: number }>(`SELECT count(*)::int n FROM category_translations`);
    expect(r.rows[0]!.n).toBe(27);
  });

  it("is idempotent", async () => {
    await seed(db, ["boss@example.com"]);
    const r = await pg.query<{ n: number }>(`SELECT count(*)::int n FROM categories`);
    expect(r.rows[0]!.n).toBe(9);
  });

  it("finds Russian text by word form (stemming)", async () => {
    const r = await pg.query<{ title: string }>(
      `SELECT title FROM post_translations WHERE search_vector @@ websearch_to_tsquery('russian', 'машины')`);
    expect(r.rows.map((x) => x.title)).toEqual(["Бесплатная машина Vitello"]);
  });
});

describe("RLS", () => {
  it("visitors see only published posts and their texts", async () => {
    expect((await as<{ slug: string }>("anon", null, `SELECT slug FROM posts`)).map((r) => r.slug)).toEqual(["free-vitello"]);
    expect(await as("anon", null, `SELECT title FROM post_translations`)).toHaveLength(1);
  });

  it("visitors cannot write", async () => {
    await expect(as("anon", null, `UPDATE posts SET status='published' RETURNING id`)).resolves.toHaveLength(0);
    await expect(as("anon", null, `INSERT INTO tags (slug) VALUES ('x')`)).rejects.toThrow(/row-level security/);
  });

  it("a signed-in non-admin is treated like a visitor", async () => {
    expect(await as("authenticated", "random@example.com", `SELECT slug FROM posts`)).toHaveLength(1);
    expect(await as("authenticated", "random@example.com", `SELECT * FROM topics`)).toHaveLength(0);
  });

  it("an admin sees drafts and can approve them", async () => {
    expect(await as("authenticated", "Boss@Example.com", `SELECT slug FROM posts`)).toHaveLength(2);
    const r = await as<{ status: string }>("authenticated", "boss@example.com",
      `UPDATE posts SET status='approved' WHERE slug='secret-draft' RETURNING status`);
    expect(r).toEqual([{ status: "approved" }]);
  });

  it("nobody can add admins through the API", async () => {
    await expect(as("authenticated", "boss@example.com", `INSERT INTO admin_emails VALUES ('evil@example.com')`))
      .rejects.toThrow(/row-level security/);
  });
});

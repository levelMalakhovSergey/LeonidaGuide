import { sql } from "drizzle-orm";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { categories as categoryList, locales } from "@leonida/shared";
import { adminEmails, categories, categoryTranslations } from "./schema";

/** Upserts categories with their names and the admin allowlist. Works with any Drizzle Postgres driver. */
export async function seed(db: PgDatabase<PgQueryResultHKT, Record<string, unknown>>, admins: string[]) {
  for (const [i, c] of categoryList.entries()) {
    const [row] = await db.insert(categories).values({ slug: c.slug, icon: c.icon, sortOrder: i })
      .onConflictDoUpdate({ target: categories.slug, set: { icon: c.icon, sortOrder: i } })
      .returning({ id: categories.id });
    for (const l of locales) {
      await db.insert(categoryTranslations).values({ categoryId: row!.id, locale: l, name: c.name[l] })
        .onConflictDoUpdate({ target: [categoryTranslations.categoryId, categoryTranslations.locale], set: { name: sql`excluded.name` } });
    }
  }
  if (admins.length) await db.insert(adminEmails).values(admins.map((email) => ({ email }))).onConflictDoNothing();
  return { categories: categoryList.length, admins: admins.length };
}

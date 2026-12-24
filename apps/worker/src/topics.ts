// Topics = facts worth a guide ("Skunk Ape in Grassrivers"). The worker searches YouTube for each one by name.
// Seed: the finds already on the map (apps/web/lib/finds.json) — only their titles, never anyone's article text.
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { schema } from "@leonida/db";
import { categorySlugs, type Locale } from "@leonida/shared";
import type { Db } from "./db";

const { topics, categories } = schema;

const findsSchema = z.array(z.object({
  id: z.string(),
  type: z.string(),
  title: z.object({ ru: z.string(), en: z.string(), pl: z.string() }),
}));

export const findsPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../web/lib/finds.json");

/** "Skunk Ape (Bigfoot)" → "gta 6 Skunk Ape Bigfoot" */
export function searchPhrase(title: string): string {
  return `gta 6 ${title.replace(/[()"«»]/g, " ").replace(/\s*\/\s*/g, " ").replace(/\s+/g, " ").trim()}`;
}

/** Adds a topic per find that is not there yet (matched by title). Returns how many were added. */
export async function importTopicsFromFinds(db: Db, file = findsPath): Promise<number> {
  const finds = findsSchema.parse(JSON.parse(await readFile(file, "utf8")));
  const cats = new Map((await db.select({ id: categories.id, slug: categories.slug }).from(categories)).map((c) => [c.slug, c.id]));
  const existing = new Set((await db.select({ title: topics.title }).from(topics)).map((t) => t.title));
  let added = 0;
  for (const f of finds) {
    if (existing.has(f.title.en)) continue;
    const slug = (categorySlugs as readonly string[]).includes(f.type) ? f.type : "easter-eggs";
    const aliases: Partial<Record<Locale, string[]>> = {
      en: [searchPhrase(f.title.en)], ru: [searchPhrase(f.title.ru)], pl: [searchPhrase(f.title.pl)],
    };
    await db.insert(topics).values({ title: f.title.en, categoryId: cats.get(slug) ?? null, aliases, sourceHint: `finds.json#${f.id}` });
    existing.add(f.title.en);
    added++;
  }
  return added;
}

export async function addTopic(db: Db, title: string, query?: string): Promise<number> {
  const [row] = await db.insert(topics).values({ title, aliases: { en: [query ?? searchPhrase(title)] } }).returning({ id: topics.id });
  return row!.id;
}

export async function listTopics(db: Db) {
  return db.select({ id: topics.id, title: topics.title, status: topics.status, lastSearchedAt: topics.lastSearchedAt })
    .from(topics).orderBy(topics.id);
}

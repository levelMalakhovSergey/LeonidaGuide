// Server-side wiring for the chat: search index from live content, DB-backed limits, Claude client.
import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { createDb, schema } from "@leonida/db";
import { sql } from "drizzle-orm";
import { getGuides, getMapLocations } from "../content";
import { mapPointTypes } from "../data";
import { allPoints, pointHref } from "../points";
import { memoryCounter, type Counter } from "./limit";
import { guideItems, pointItems, type SearchItem } from "./search";

let index: { at: number; items: Promise<SearchItem[]> } | null = null;

/** Guides + map points, rebuilt at most every 5 minutes per server instance. */
export function searchIndex(): Promise<SearchItem[]> {
  if (!index || Date.now() - index.at > 5 * 60_000) {
    index = {
      at: Date.now(),
      items: (async () => {
        const [guides, dbPoints] = await Promise.all([getGuides(), getMapLocations(mapPointTypes.map((m) => m.type))]);
        return [...guideItems(guides), ...pointItems([...dbPoints, ...allPoints], pointHref)];
      })(),
    };
  }
  return index.items;
}

let counter: Counter | null = null;
export function chatCounter(): Counter {
  if (counter) return counter;
  const url = process.env.DATABASE_URL;
  if (!url) return (counter = memoryCounter()); // local dev without a database
  const db = createDb(url);
  const { chatUsage } = schema;
  counter = async (day, key) => {
    const [row] = await db.insert(chatUsage).values({ day, key, count: 1 })
      .onConflictDoUpdate({ target: [chatUsage.day, chatUsage.key], set: { count: sql`${chatUsage.count} + 1` } })
      .returning({ count: chatUsage.count });
    return row?.count ?? 1;
  };
  return counter;
}

export const chatConfig = () => ({
  model: process.env.CHAT_MODEL || "claude-haiku-5-5",
  perVisitor: Number(process.env.CHAT_PER_VISITOR_DAILY || 30),
  global: Number(process.env.CHAT_DAILY_LIMIT || 1000),
  salt: process.env.CHAT_SALT || process.env.SUPABASE_SECRET_KEY || "leonida",
});

let claude: Anthropic | null = null;
export function chatClaude(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  return (claude ??= new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, maxRetries: 2 }));
}

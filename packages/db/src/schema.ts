// Database schema (Supabase Postgres). Row-level security lives in migrations/0001_rls.sql.
// Change a table here → `pnpm db:generate` writes a new SQL migration → review it → `pnpm db:migrate`.
import { sql } from "drizzle-orm";
import {
  boolean, customType, index, integer, jsonb, pgEnum, pgTable, primaryKey, real, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { locales, platforms, postStatuses, topicStatuses, type Locale } from "@leonida/shared";

type I18n = Partial<Record<Locale, string>>;

const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

export const localeEnum = pgEnum("locale", locales);
export const platformEnum = pgEnum("platform", platforms);
export const postStatusEnum = pgEnum("post_status", postStatuses);
export const topicStatusEnum = pgEnum("topic_status", topicStatuses);
/** Where a source is in the pipeline. */
export const sourceStageEnum = pgEnum("source_stage", ["fetched", "analyzed", "generated", "skipped", "failed"]);
export const locationStatusEnum = pgEnum("location_status", ["draft", "published", "hidden"]);

// ---------- Taxonomy ----------

export const categories = pgTable("categories", {
  id: smallint("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  icon: text("icon").notNull(),
  sortOrder: smallint("sort_order").notNull().default(0),
});

export const categoryTranslations = pgTable("category_translations", {
  categoryId: smallint("category_id").notNull().references(() => categories.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  name: text("name").notNull(),
}, (t) => [primaryKey({ columns: [t.categoryId, t.locale] })]);

export const tags = pgTable("tags", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  slug: text("slug").notNull().unique(),
  name: jsonb("name").$type<I18n>().notNull().default({}),
});

// ---------- Sources (videos) ----------

export const sources = pgTable("sources", {
  id: uuid("id").primaryKey().defaultRandom(),
  platform: platformEnum("platform").notNull(),
  externalId: text("external_id").notNull(),
  url: text("url").notNull(),
  authorName: text("author_name"),
  authorUrl: text("author_url"),
  title: text("title"),
  description: text("description"),
  thumbnailUrl: text("thumbnail_url"),
  durationSec: integer("duration_sec"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  /** Raw API payload (videos.list / oEmbed), kept for re-processing. */
  raw: jsonb("raw"),
  /** Gemini's structured analysis (VideoAnalysis from @leonida/shared). */
  analysis: jsonb("analysis"),
  stage: sourceStageEnum("stage").notNull().default("fetched"),
  error: text("error"),
  /** Which prompt versions produced `analysis` / the draft, to re-run after prompt changes. */
  promptVersion: text("prompt_version"),
  topicId: integer("topic_id").references(() => topics.id, { onDelete: "set null" }),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("sources_platform_external_id").on(t.platform, t.externalId),
  index("sources_stage").on(t.stage),
]);

// ---------- Posts (guides) ----------

export const posts = pgTable("posts", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: text("slug").notNull().unique(),
  categoryId: smallint("category_id").notNull().references(() => categories.id),
  status: postStatusEnum("status").notNull().default("draft"),
  /** Short English key of what the guide is about; new sources with the same key merge into this post. */
  topicKey: text("topic_key"),
  coverImageUrl: text("cover_image_url"),
  gameVersion: text("game_version"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  /** auth.users id of the admin who approved / rejected it. */
  reviewedBy: uuid("reviewed_by"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
}, (t) => [
  index("posts_status").on(t.status),
  index("posts_topic_key").on(t.topicKey),
  index("posts_category").on(t.categoryId),
]);

/** A post can be built from several videos (same topic, different authors). */
export const postSources = pgTable("post_sources", {
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  sourceId: uuid("source_id").notNull().references(() => sources.id, { onDelete: "cascade" }),
  isPrimary: boolean("is_primary").notNull().default(false),
}, (t) => [primaryKey({ columns: [t.postId, t.sourceId] })]);

export type Step = { text: string; videoSec?: number; imageUrl?: string };

export const postTranslations = pgTable("post_translations", {
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  locale: localeEnum("locale").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull(),
  steps: jsonb("steps").$type<Step[]>().notNull().default([]),
  bodyMd: text("body_md"),
  /** Full-text search. Postgres has no Polish dictionary, so pl uses `simple` (no stemming). */
  searchVector: tsvector("search_vector").generatedAlwaysAs(sql`
    setweight(to_tsvector(CASE locale WHEN 'ru' THEN 'russian'::regconfig WHEN 'en' THEN 'english'::regconfig ELSE 'simple'::regconfig END, coalesce(title, '')), 'A') ||
    setweight(to_tsvector(CASE locale WHEN 'ru' THEN 'russian'::regconfig WHEN 'en' THEN 'english'::regconfig ELSE 'simple'::regconfig END, coalesce(summary, '')), 'B') ||
    setweight(to_tsvector(CASE locale WHEN 'ru' THEN 'russian'::regconfig WHEN 'en' THEN 'english'::regconfig ELSE 'simple'::regconfig END, coalesce(body_md, '')), 'C')`),
}, (t) => [
  primaryKey({ columns: [t.postId, t.locale] }),
  index("post_translations_search").using("gin", t.searchVector),
]);

export const postTags = pgTable("post_tags", {
  postId: uuid("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  tagId: integer("tag_id").notNull().references(() => tags.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.postId, t.tagId] })]);

// ---------- Topics (what to look for) ----------

export const topics = pgTable("topics", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  categoryId: smallint("category_id").references(() => categories.id),
  /** Search phrases per language: { en: ["bigfoot gta 6"], ru: [...], pl: [...] } */
  aliases: jsonb("aliases").$type<Partial<Record<Locale, string[]>>>().notNull().default({}),
  status: topicStatusEnum("status").notNull().default("new"),
  /** Where the topic idea came from — for us only, never shown on the site. */
  sourceHint: text("source_hint"),
  createdAt: createdAt(),
  lastSearchedAt: timestamp("last_searched_at", { withTimezone: true }),
}, (t) => [index("topics_status").on(t.status)]);

// ---------- Map ----------

export const mapLocations = pgTable("map_locations", {
  /** Stable id (e.g. "f-skunk-ape", "g-L123"): "found" marks in browsers and /map?point= links depend on it. */
  id: text("id").primaryKey(),
  slug: text("slug"),
  type: text("type").notNull(),
  region: text("region"),
  x: real("x").notNull(),
  y: real("y").notNull(),
  /** Uncertainty radius in game meters; null = exact. */
  radiusM: integer("radius_m"),
  title: jsonb("title").$type<I18n>().notNull(),
  text: jsonb("text").$type<I18n>(),
  sources: jsonb("sources").$type<string[]>().notNull().default([]),
  postId: uuid("post_id").references(() => posts.id, { onDelete: "set null" }),
  status: locationStatusEnum("status").notNull().default("draft"),
  /** Set when the worker placed the point by a place name from the video ("Waning Sands (area)"); cleared once an admin saves it. */
  autoPlaced: text("auto_placed"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("map_locations_type_slug").on(t.type, t.slug),
  index("map_locations_status").on(t.status),
]);

// ---------- Admin & bookkeeping ----------

/** Emails allowed into /admin (checked by public.is_admin() in RLS). */
export const adminEmails = pgTable("admin_emails", {
  email: text("email").primaryKey(),
});

/** API units spent per day, to stay inside the YouTube quota (10,000/day) and spot runaway LLM costs. */
export const apiUsage = pgTable("api_usage", {
  day: text("day").notNull(), // YYYY-MM-DD (UTC)
  api: text("api").notNull(), // youtube | gemini | claude
  units: integer("units").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.api] })]);

/** Site AI chat: messages per day per visitor (hashed IP, never the raw address) and a "global" row. */
export const chatUsage = pgTable("chat_usage", {
  day: text("day").notNull(), // YYYY-MM-DD (UTC)
  key: text("key").notNull(), // sha256(ip + day + salt) or "global"
  count: integer("count").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.key] })]);

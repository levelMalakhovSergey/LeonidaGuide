// Shapes of what the admin reads from Supabase (validated, never trusted blindly) and of the edit form.
import { categorySlugs, locales, postStatuses, videoAnalysisSchema } from "@leonida/shared";
import { z } from "zod";

const step = z.object({ text: z.string(), videoSec: z.number().optional(), imageUrl: z.string().optional() });
const translation = z.object({
  locale: z.enum(locales), title: z.string(), summary: z.string(),
  steps: z.array(step).default([]),
});
const source = z.object({
  url: z.string(), external_id: z.string(), platform: z.string(), author_name: z.string().nullable(), author_url: z.string().nullable(),
  title: z.string().nullable(), description: z.string().nullable(),
  analysis: videoAnalysisSchema.partial().nullable().catch(null),
});
/** PostgREST returns a to-one relation as an object, but older setups as a one-item array. */
const one = <T extends z.ZodType>(s: T) => z.union([s, z.array(s).transform((a) => a[0] ?? null)]).nullable();

export const queueRowSchema = z.object({
  id: z.string(), slug: z.string(), status: z.enum(postStatuses), created_at: z.string(), cover_image_url: z.string().nullable(),
  categories: one(z.object({ slug: z.string() })),
  post_translations: z.array(translation.pick({ locale: true, title: true, summary: true })),
  post_sources: z.array(z.object({ is_primary: z.boolean(), sources: one(source.pick({ author_name: true, url: true })) })),
});
export type QueueRow = z.infer<typeof queueRowSchema>;

export const postRowSchema = z.object({
  id: z.string(), slug: z.string(), status: z.enum(postStatuses), created_at: z.string(), category_id: z.number(),
  topic_key: z.string().nullable(), cover_image_url: z.string().nullable(), published_at: z.string().nullable(),
  post_translations: z.array(translation),
  post_sources: z.array(z.object({ is_primary: z.boolean(), sources: one(source) })),
});
export type PostRow = z.infer<typeof postRowSchema>;

export const categoryRowSchema = z.object({
  id: z.number(), slug: z.enum(categorySlugs), sort_order: z.number(),
  category_translations: z.array(z.object({ locale: z.enum(locales), name: z.string() })),
});

// ---- form ----

export const formStepSchema = z.object({ text: z.string().trim().min(3).max(400), videoSec: z.number().min(0).optional() });
const formTranslation = z.object({
  title: z.string().trim().min(3).max(90),
  summary: z.string().trim().min(10).max(300),
  steps: z.array(formStepSchema).min(1).max(15),
});
export const postFormSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(80),
  categoryId: z.number().int().positive(),
  translations: z.object({ ru: formTranslation, en: formTranslation, pl: formTranslation }),
});
export type PostForm = z.infer<typeof postFormSchema>;

export function toForm(p: PostRow): PostForm {
  const byLocale = Object.fromEntries(p.post_translations.map((t) => [t.locale, t]));
  const tr = (l: (typeof locales)[number]) => ({
    title: byLocale[l]?.title ?? "", summary: byLocale[l]?.summary ?? "",
    steps: (byLocale[l]?.steps ?? []).map((s) => (s.videoSec === undefined ? { text: s.text } : { text: s.text, videoSec: s.videoSec })),
  });
  return { slug: p.slug, categoryId: p.category_id, translations: { ru: tr("ru"), en: tr("en"), pl: tr("pl") } };
}

/** "1:05" for 65 seconds. */
export const fmtSec = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

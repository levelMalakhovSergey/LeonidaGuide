import { z } from "zod";
import { categorySlugs } from "../categories";

const kebab = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const translation = z.object({
  title: z.string().min(3).max(90),
  summary: z.string().min(10).max(300),
  steps: z.array(z.object({
    text: z.string().min(3).max(400),
    /** Second in the source video that shows this step, so the page can jump the player there. */
    videoSec: z.number().min(0).nullable(),
  })).min(1).max(15),
});

export const guideBodySchema = z.object({
  category: z.enum(categorySlugs),
  tags: z.array(z.string().regex(kebab)).max(8),
  /** Short English key of the topic ("bigfoot-grassrivers", "free-pegassi-vitello"), used to merge duplicate guides. */
  topicKey: z.string().regex(kebab).max(60),
  translations: z.object({ ru: translation, en: translation, pl: translation }),
  /** id from <place_candidates> where the guide's object is (the worker puts the map point there), or null. */
  placeId: z.string().max(80).nullable().describe("id of the place candidate where the thing the guide is about is located, or null"),
});

/** What Claude returns for one source: a verdict, and a guide in all three site languages when it is relevant.
 *  Kept as one flat object (no top-level union) so it works as a structured-output schema. */
export const generatedGuideSchema = z.object({
  relevant: z.boolean(),
  reason: z.string().max(300).describe("Why the video is or is not a usable GTA 6 guide."),
  guide: guideBodySchema.nullable(),
}).refine((g) => !g.relevant || g.guide !== null, { message: "a relevant verdict needs a guide", path: ["guide"] });

export type GuideBody = z.infer<typeof guideBodySchema>;
export type GeneratedGuide = z.infer<typeof generatedGuideSchema>;

import { z } from "zod";

/** What Gemini returns after watching one short video. Facts only, in English; the guide text is written later by Claude. */
export const videoAnalysisSchema = z.object({
  isGta6: z.boolean().describe("The video shows Grand Theft Auto VI gameplay (not GTA V, not a fan concept)."),
  isGuide: z.boolean().describe("The video teaches how to do or find something, rather than just showing a clip."),
  language: z.string().describe("Main spoken / on-screen language, BCP-47, e.g. en, ru, pl."),
  summary: z.string().max(600).describe("One or two sentences: what the viewer learns."),
  steps: z.array(z.object({
    startSec: z.number().min(0),
    action: z.string().max(300).describe("What the player does at this point, in plain words."),
  })).max(20),
  entities: z.object({
    vehicles: z.array(z.string()).max(20),
    locations: z.array(z.string()).max(20).describe("In-game place names as shown or said: districts, streets, landmarks."),
    items: z.array(z.string()).max(20),
    characters: z.array(z.string()).max(20),
  }),
  onScreenText: z.array(z.string()).max(30).describe("Short texts visible on screen (titles, captions, codes)."),
  confidence: z.number().min(0).max(1).describe("How sure the model is that the steps are complete and correct."),
});
export type VideoAnalysis = z.infer<typeof videoAnalysisSchema>;

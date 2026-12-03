import { z } from "zod";

/** What Gemini returns after watching one short video. Facts only, in English; the guide text is written later by Claude. */
export const videoAnalysisSchema = z.object({
  gameEvidence: z.string().max(400).describe("What in the picture or sound tells which game this is (place names, characters, HUD, on-screen text). Written before deciding isGta6."),
  isGta6: z.boolean().describe("The footage is Grand Theft Auto VI, or is consistent with it. False only with clear signs of another game."),
  isGuide: z.boolean().describe("The video teaches how to do or find something, rather than just showing a clip."),
  notGuideReason: z.string().max(300).nullable().describe("If isGuide is false: why, in one sentence. Otherwise null."),
  language: z.string().describe("Main spoken / on-screen language, BCP-47, e.g. en, ru, pl."),
  summary: z.string().max(600).describe("One or two sentences: what the viewer learns."),
  bestFrameSec: z.number().min(0).nullable().describe("Second where the guide's main object (vehicle, item, place, creature) is seen most clearly and fully; null if never clearly shown. The site's player starts here."),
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

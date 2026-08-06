import { z } from "zod";

/** Same taxonomy as items.category (src/lib/ai/analyze.ts) and the
 * extension's client-side category guess — see extension/content.js. */
export const AUTO_SAVE_CATEGORIES = [
  "outerwear",
  "tops",
  "bottoms",
  "dresses",
  "shoes",
  "accessories",
  "bags",
  "activewear",
  "swimwear",
  "other",
] as const;

export const autoSaveSettingsSchema = z.object({
  enabled: z.boolean(),
  categoryAllowlist: z.array(z.enum(AUTO_SAVE_CATEGORIES)).max(AUTO_SAVE_CATEGORIES.length),
  brandAllowlist: z.array(z.string().trim().min(1).max(60)).max(50),
  budgetMax: z.number().positive().max(1_000_000).nullable(),
  onlyIfSizeExists: z.boolean(),
  neverSaveSoldOut: z.boolean(),
  siteDenylist: z.array(z.string().trim().min(1).max(200)).max(100),
  pausedUntil: z.string().nullable(), // ISO timestamp, or null to resume immediately
});
export type AutoSaveSettingsInput = z.infer<typeof autoSaveSettingsSchema>;

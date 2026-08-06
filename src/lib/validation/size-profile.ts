import { z } from "zod";

const regionEnum = z.enum(["US", "EU", "UK", "letter"]);
const fitEnum = z.enum(["slim", "regular", "relaxed", "oversized"]);
const categoryEnum = z.enum([
  "tops",
  "shirts",
  "jackets",
  "pants",
  "jeans",
  "shorts",
  "shoes",
  "belts",
  "rings",
  "hats",
  "accessories",
]);

const numericField = z
  .union([z.string(), z.number()])
  .transform((v) => (typeof v === "string" ? (v.trim() === "" ? null : Number(v)) : v))
  .pipe(z.number().positive().max(999).nullable())
  .nullable()
  .optional();

export const sizeProfileEntrySchema = z.object({
  category: categoryEnum,
  region: regionEnum,
  sizeLabel: z.string().trim().max(40).nullable().optional(),
  fit: fitEnum,
  chest: numericField,
  waist: numericField,
  inseam: numericField,
  neck: numericField,
  sleeve: numericField,
});
export type SizeProfileEntry = z.infer<typeof sizeProfileEntrySchema>;

export const brandSizeEntrySchema = z.object({
  brand: z.string().trim().min(1, "Brand is required").max(60),
  category: z.string().trim().min(1, "Category is required").max(40),
  region: regionEnum,
  sizeLabel: z.string().trim().min(1, "Size is required").max(40),
  note: z.string().trim().max(140).nullable().optional(),
});
export type BrandSizeEntry = z.infer<typeof brandSizeEntrySchema>;

export const onboardingPayloadSchema = z.object({
  username: z.string().trim().max(30).nullable().optional(),
  sizeProfiles: z.array(sizeProfileEntrySchema).max(11),
  brandSizes: z.array(brandSizeEntrySchema).max(10),
});
/** Parsed/output shape — numeric fields are `number | null` after transform. */
export type OnboardingPayload = z.infer<typeof onboardingPayloadSchema>;
/** Raw shape the client sends before parsing — numeric fields are still
 * strings from form inputs. Server actions accept this and parse it. */
export type OnboardingPayloadInput = z.input<typeof onboardingPayloadSchema>;

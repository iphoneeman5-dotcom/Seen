import type { FitPreference, SizeProfileCategory, SizeRegion } from "@/types/database";

/**
 * Per-category configuration for the size profile wizard (onboarding) and
 * the equivalent editor in Settings. One source of truth for which fields
 * are relevant to a category, so the two surfaces never drift apart.
 */
export const SIZE_CATEGORIES: {
  key: SizeProfileCategory;
  label: string;
  sizeLabelPlaceholder: string;
  regions: SizeRegion[];
  measurements: Array<"chest" | "waist" | "inseam" | "neck" | "sleeve">;
  showFit: boolean;
}[] = [
  { key: "tops", label: "Tops", sizeLabelPlaceholder: "e.g. M", regions: ["US", "EU", "UK", "letter"], measurements: ["chest"], showFit: true },
  { key: "shirts", label: "Shirts", sizeLabelPlaceholder: "e.g. 15.5/34", regions: ["US", "EU", "UK", "letter"], measurements: ["chest", "neck", "sleeve"], showFit: true },
  { key: "jackets", label: "Jackets", sizeLabelPlaceholder: "e.g. 40R", regions: ["US", "EU", "UK", "letter"], measurements: ["chest", "sleeve"], showFit: true },
  { key: "pants", label: "Pants", sizeLabelPlaceholder: "e.g. 32", regions: ["US", "EU", "UK"], measurements: ["waist", "inseam"], showFit: true },
  { key: "jeans", label: "Jeans", sizeLabelPlaceholder: "e.g. 32x30", regions: ["US", "EU", "UK"], measurements: ["waist", "inseam"], showFit: true },
  { key: "shorts", label: "Shorts", sizeLabelPlaceholder: "e.g. 32", regions: ["US", "EU", "UK"], measurements: ["waist"], showFit: true },
  { key: "shoes", label: "Shoes", sizeLabelPlaceholder: "e.g. 10", regions: ["US", "EU", "UK"], measurements: [], showFit: false },
  { key: "belts", label: "Belts", sizeLabelPlaceholder: "e.g. 34", regions: ["US", "EU", "UK"], measurements: ["waist"], showFit: false },
  { key: "rings", label: "Rings", sizeLabelPlaceholder: "e.g. 7", regions: ["US", "EU", "UK"], measurements: [], showFit: false },
  { key: "hats", label: "Hats", sizeLabelPlaceholder: "e.g. M or 58cm", regions: ["US", "EU", "letter"], measurements: [], showFit: false },
  { key: "accessories", label: "Accessories", sizeLabelPlaceholder: "e.g. One size", regions: ["US", "EU", "UK", "letter"], measurements: [], showFit: false },
];

export const FIT_OPTIONS: { value: FitPreference; label: string }[] = [
  { value: "slim", label: "Slim" },
  { value: "regular", label: "Regular" },
  { value: "relaxed", label: "Relaxed" },
  { value: "oversized", label: "Oversized" },
];

export const MEASUREMENT_LABELS: Record<"chest" | "waist" | "inseam" | "neck" | "sleeve", string> = {
  chest: "Chest (in)",
  waist: "Waist (in)",
  inseam: "Inseam (in)",
  neck: "Neck (in)",
  sleeve: "Sleeve (in)",
};

export function categoryConfig(key: SizeProfileCategory) {
  return SIZE_CATEGORIES.find((c) => c.key === key)!;
}

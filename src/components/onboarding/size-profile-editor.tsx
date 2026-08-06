"use client";

import { useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { fadeUp } from "@/lib/motion";
import { SIZE_CATEGORIES, FIT_OPTIONS, MEASUREMENT_LABELS, categoryConfig } from "@/lib/size-profile-config";
import type { SizeProfile, BrandSize, SizeProfileCategory, SizeRegion, FitPreference } from "@/types/database";
import type { OnboardingPayloadInput } from "@/lib/validation/size-profile";

type CategoryState = {
  region: SizeRegion;
  sizeLabel: string;
  fit: FitPreference;
  chest: string;
  waist: string;
  inseam: string;
  neck: string;
  sleeve: string;
};

type BrandRow = {
  key: string;
  brand: string;
  category: string;
  region: SizeRegion;
  sizeLabel: string;
};

const EMPTY_CATEGORY_STATE: CategoryState = {
  region: "US",
  sizeLabel: "",
  fit: "regular",
  chest: "",
  waist: "",
  inseam: "",
  neck: "",
  sleeve: "",
};

function fromExisting(profile?: SizeProfile): CategoryState {
  if (!profile) return { ...EMPTY_CATEGORY_STATE };
  return {
    region: profile.region,
    sizeLabel: profile.size_label ?? "",
    fit: profile.fit,
    chest: profile.chest?.toString() ?? "",
    waist: profile.waist?.toString() ?? "",
    inseam: profile.inseam?.toString() ?? "",
    neck: profile.neck?.toString() ?? "",
    sleeve: profile.sleeve?.toString() ?? "",
  };
}

export function buildPayload(
  selected: SizeProfileCategory[],
  categoryState: Record<string, CategoryState>,
  brandRows: BrandRow[]
): Pick<OnboardingPayloadInput, "sizeProfiles" | "brandSizes"> {
  return {
    sizeProfiles: selected.map((key) => {
      const s = categoryState[key] ?? EMPTY_CATEGORY_STATE;
      return {
        category: key,
        region: s.region,
        sizeLabel: s.sizeLabel || null,
        fit: s.fit,
        chest: s.chest || null,
        waist: s.waist || null,
        inseam: s.inseam || null,
        neck: s.neck || null,
        sleeve: s.sleeve || null,
      };
    }),
    brandSizes: brandRows
      .filter((r) => r.brand.trim() && r.category.trim() && r.sizeLabel.trim())
      .map((r) => ({
        brand: r.brand.trim(),
        category: r.category.trim(),
        region: r.region,
        sizeLabel: r.sizeLabel.trim(),
        note: null,
      })),
  };
}

export function useSizeProfileEditor(initialSizeProfiles: SizeProfile[] = [], initialBrandSizes: BrandSize[] = []) {
  const [selected, setSelected] = useState<SizeProfileCategory[]>(initialSizeProfiles.map((p) => p.category));
  const [categoryState, setCategoryState] = useState<Record<string, CategoryState>>(() => {
    const init: Record<string, CategoryState> = {};
    for (const p of initialSizeProfiles) init[p.category] = fromExisting(p);
    return init;
  });
  const [brandRows, setBrandRows] = useState<BrandRow[]>(
    initialBrandSizes.map((b) => ({ key: b.id, brand: b.brand, category: b.category, region: b.region, sizeLabel: b.size_label }))
  );

  // Captured once, at mount — used to diff against current state on save so
  // a deselected category or removed brand row actually deletes the old
  // row instead of just leaving it stale in the database.
  const initialCategoriesRef = useRef<SizeProfileCategory[]>(initialSizeProfiles.map((p) => p.category));
  const initialBrandIdsRef = useRef<string[]>(initialBrandSizes.map((b) => b.id));

  function toggleCategory(key: SizeProfileCategory) {
    setSelected((prev) => {
      if (prev.includes(key)) return prev.filter((k) => k !== key);
      return [...prev, key];
    });
    setCategoryState((prev) => (prev[key] ? prev : { ...prev, [key]: { ...EMPTY_CATEGORY_STATE } }));
  }

  function updateCategory(key: string, patch: Partial<CategoryState>) {
    setCategoryState((prev) => ({ ...prev, [key]: { ...(prev[key] ?? EMPTY_CATEGORY_STATE), ...patch } }));
  }

  function addBrandRow() {
    setBrandRows((prev) => [...prev, { key: `new-${prev.length}-${Date.now() % 100000}`, brand: "", category: "", region: "US", sizeLabel: "" }]);
  }

  function updateBrandRow(key: string, patch: Partial<BrandRow>) {
    setBrandRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeBrandRow(key: string) {
    setBrandRows((prev) => prev.filter((r) => r.key !== key));
  }

  /** Categories that existed on load but are no longer selected — the
   * caller should delete these on save so unchecking a category actually
   * removes it instead of leaving a stale row. */
  function removedCategories(): SizeProfileCategory[] {
    return initialCategoriesRef.current.filter((c) => !selected.includes(c));
  }

  /** Existing (server-backed) brand rows the user deleted via the trash
   * icon — the caller should delete these ids on save. */
  function removedBrandIds(): string[] {
    const currentIds = new Set(brandRows.map((r) => r.key));
    return initialBrandIdsRef.current.filter((id) => !currentIds.has(id));
  }

  return {
    selected,
    categoryState,
    brandRows,
    toggleCategory,
    updateCategory,
    addBrandRow,
    updateBrandRow,
    removeBrandRow,
    removedCategories,
    removedBrandIds,
  };
}

export function CategoryPicker({
  selected,
  onToggle,
}: {
  selected: SizeProfileCategory[];
  onToggle: (key: SizeProfileCategory) => void;
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {SIZE_CATEGORIES.map((c) => {
        const active = selected.includes(c.key);
        return (
          <button
            key={c.key}
            type="button"
            onClick={() => onToggle(c.key)}
            className={cn(
              "rounded-full border px-4 py-2 text-sm transition-all",
              active
                ? "border-brand bg-brand text-brand-foreground shadow-sm shadow-brand/20"
                : "border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground"
            )}
          >
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

export function CategoryForms({
  selected,
  categoryState,
  onUpdate,
}: {
  selected: SizeProfileCategory[];
  categoryState: Record<string, CategoryState>;
  onUpdate: (key: string, patch: Partial<CategoryState>) => void;
}) {
  return (
    <AnimatePresence initial={false}>
      {selected.map((key) => {
        const config = categoryConfig(key);
        const state = categoryState[key] ?? EMPTY_CATEGORY_STATE;
        return (
          <motion.div
            key={key}
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, height: 0, marginBottom: 0 }}
            className="glass rounded-2xl p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-medium">{config.label}</h3>
              {config.showFit && (
                <Badge variant="outline" className="capitalize">
                  {state.fit}
                </Badge>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Region</Label>
                <select
                  value={state.region}
                  onChange={(e) => onUpdate(key, { region: e.target.value as SizeRegion })}
                  className="h-10 rounded-xl border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                >
                  {config.regions.map((r) => (
                    <option key={r} value={r}>
                      {r === "letter" ? "Letter (S/M/L)" : r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <Label className="text-xs text-muted-foreground">Size</Label>
                <Input
                  value={state.sizeLabel}
                  placeholder={config.sizeLabelPlaceholder}
                  onChange={(e) => onUpdate(key, { sizeLabel: e.target.value })}
                />
              </div>

              {config.showFit && (
                <div className="flex flex-col gap-1.5">
                  <Label className="text-xs text-muted-foreground">Fit preference</Label>
                  <select
                    value={state.fit}
                    onChange={(e) => onUpdate(key, { fit: e.target.value as FitPreference })}
                    className="h-10 rounded-xl border border-input bg-transparent px-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
                  >
                    {FIT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {config.measurements.map((m) => (
                <div key={m} className="flex flex-col gap-1.5">
                  <Label className="text-xs text-muted-foreground">{MEASUREMENT_LABELS[m]}</Label>
                  <Input
                    type="number"
                    inputMode="decimal"
                    step="0.5"
                    min="0"
                    value={state[m]}
                    onChange={(e) => onUpdate(key, { [m]: e.target.value } as Partial<CategoryState>)}
                    placeholder="optional"
                  />
                </div>
              ))}
            </div>
          </motion.div>
        );
      })}
    </AnimatePresence>
  );
}

export function BrandOverrides({
  rows,
  onAdd,
  onUpdate,
  onRemove,
}: {
  rows: BrandRow[];
  onAdd: () => void;
  onUpdate: (key: string, patch: Partial<BrandRow>) => void;
  onRemove: (key: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-medium">Brand-specific sizes</h3>
          <p className="text-xs text-muted-foreground">Optional — e.g. &ldquo;Nike Shoes runs US 9.5&rdquo;.</p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={onAdd}>
          <Plus className="size-3.5" /> Add
        </Button>
      </div>

      {rows.map((row) => (
        <div key={row.key} className="glass flex flex-wrap items-end gap-2 rounded-2xl p-3">
          <div className="flex min-w-[7rem] flex-1 flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Brand</Label>
            <Input value={row.brand} placeholder="Nike" onChange={(e) => onUpdate(row.key, { brand: e.target.value })} />
          </div>
          <div className="flex min-w-[7rem] flex-1 flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Category</Label>
            <Input value={row.category} placeholder="Shoes" onChange={(e) => onUpdate(row.key, { category: e.target.value })} />
          </div>
          <div className="flex w-24 flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Region</Label>
            <select
              value={row.region}
              onChange={(e) => onUpdate(row.key, { region: e.target.value as SizeRegion })}
              className="h-10 rounded-xl border border-input bg-transparent px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              <option value="US">US</option>
              <option value="EU">EU</option>
              <option value="UK">UK</option>
              <option value="letter">Letter</option>
            </select>
          </div>
          <div className="flex min-w-[6rem] flex-1 flex-col gap-1">
            <Label className="text-xs text-muted-foreground">Size</Label>
            <Input value={row.sizeLabel} placeholder="9.5" onChange={(e) => onUpdate(row.key, { sizeLabel: e.target.value })} />
          </div>
          <Button type="button" variant="ghost" size="icon" onClick={() => onRemove(row.key)} aria-label="Remove">
            <Trash2 className="size-4 text-muted-foreground" />
          </Button>
        </div>
      ))}
    </div>
  );
}

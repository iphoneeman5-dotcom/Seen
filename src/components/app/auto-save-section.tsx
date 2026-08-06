"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { updateAutoSaveSettings } from "@/lib/actions/auto-save";
import { AUTO_SAVE_CATEGORIES } from "@/lib/validation/auto-save";
import type { AutoSaveSettings } from "@/types/database";

const CATEGORY_LABELS: Record<(typeof AUTO_SAVE_CATEGORIES)[number], string> = {
  outerwear: "Outerwear",
  tops: "Tops",
  bottoms: "Bottoms",
  dresses: "Dresses",
  shoes: "Shoes",
  accessories: "Accessories",
  bags: "Bags",
  activewear: "Activewear",
  swimwear: "Swimwear",
  other: "Other",
};

function TagInput({
  values,
  onChange,
  placeholder,
}: {
  values: string[];
  onChange: (next: string[]) => void;
  placeholder: string;
}) {
  const [draft, setDraft] = useState("");

  function commit() {
    const v = draft.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setDraft("");
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-input px-2.5 py-2">
      {values.map((v) => (
        <Badge key={v} variant="secondary" className="gap-1 pr-1">
          {v}
          <button
            type="button"
            onClick={() => onChange(values.filter((x) => x !== v))}
            className="rounded-full p-0.5 hover:bg-foreground/10"
            aria-label={`Remove ${v}`}
          >
            <X className="size-2.5" />
          </button>
        </Badge>
      ))}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === ",") {
            e.preventDefault();
            commit();
          } else if (e.key === "Backspace" && !draft && values.length) {
            onChange(values.slice(0, -1));
          }
        }}
        onBlur={commit}
        placeholder={values.length ? "" : placeholder}
        className="min-w-[8rem] flex-1 bg-transparent py-1 text-sm outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}

export function AutoSaveSection({ initialSettings }: { initialSettings: AutoSaveSettings | null }) {
  const [enabled, setEnabled] = useState(initialSettings?.enabled ?? false);
  const [categories, setCategories] = useState<string[]>(initialSettings?.category_allowlist ?? []);
  const [brands, setBrands] = useState<string[]>(initialSettings?.brand_allowlist ?? []);
  const [sites, setSites] = useState<string[]>(initialSettings?.site_denylist ?? []);
  const [budgetMax, setBudgetMax] = useState(initialSettings?.budget_max?.toString() ?? "");
  const [onlyIfSizeExists, setOnlyIfSizeExists] = useState(initialSettings?.only_if_size_exists ?? false);
  const [neverSaveSoldOut, setNeverSaveSoldOut] = useState(initialSettings?.never_save_sold_out ?? true);
  const [pausedUntil, setPausedUntil] = useState<string | null>(initialSettings?.paused_until ?? null);
  const [isPending, startTransition] = useTransition();

  const isPaused = pausedUntil ? new Date(pausedUntil) > new Date() : false;

  function toggleCategory(key: string) {
    setCategories((prev) => (prev.includes(key) ? prev.filter((c) => c !== key) : [...prev, key]));
  }

  function handleSave() {
    startTransition(async () => {
      try {
        await updateAutoSaveSettings({
          enabled,
          categoryAllowlist: categories as (typeof AUTO_SAVE_CATEGORIES)[number][],
          brandAllowlist: brands,
          budgetMax: budgetMax.trim() ? Number(budgetMax) : null,
          onlyIfSizeExists,
          neverSaveSoldOut,
          siteDenylist: sites,
          pausedUntil,
        });
        toast.success("Auto Save settings saved.");
      } catch {
        toast.error("Couldn't save Auto Save settings.");
      }
    });
  }

  function pauseFor(hours: number) {
    const until = new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
    setPausedUntil(until);
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between rounded-2xl bg-secondary/60 p-4">
        <div>
          <p className="text-sm font-medium">Smart Auto Save</p>
          <p className="text-xs text-muted-foreground">
            Off by default. When on, Seen can save a product on its own — only when everything below matches.
          </p>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>

      {isPaused && (
        <div className="flex items-center justify-between rounded-xl bg-warning-subtle px-3.5 py-2.5 text-xs text-warning-foreground">
          <span>Paused until {new Date(pausedUntil!).toLocaleString()}</span>
          <button type="button" onClick={() => setPausedUntil(null)} className="underline underline-offset-2">
            Resume now
          </button>
        </div>
      )}

      <div className={cn("flex flex-col gap-5", !enabled && "opacity-50")}>
        <div>
          <Label className="mb-2 block text-xs text-muted-foreground">Only auto-save these categories</Label>
          <div className="flex flex-wrap gap-2">
            {AUTO_SAVE_CATEGORIES.map((c) => {
              const active = categories.includes(c);
              return (
                <button
                  key={c}
                  type="button"
                  disabled={!enabled}
                  onClick={() => toggleCategory(c)}
                  className={cn(
                    "rounded-full border px-3.5 py-1.5 text-xs transition-all",
                    active
                      ? "border-brand bg-brand text-brand-foreground"
                      : "border-border bg-transparent text-muted-foreground hover:border-foreground/30 hover:text-foreground"
                  )}
                >
                  {CATEGORY_LABELS[c]}
                </button>
              );
            })}
          </div>
          <p className="mt-1.5 text-xs text-muted-foreground">Leave empty to allow every category.</p>
        </div>

        <div>
          <Label className="mb-2 block text-xs text-muted-foreground">Only auto-save these brands</Label>
          <TagInput values={brands} onChange={setBrands} placeholder="Type a brand and press Enter" />
          <p className="mt-1.5 text-xs text-muted-foreground">Leave empty to allow every brand.</p>
        </div>

        <div>
          <Label htmlFor="budget-max" className="mb-2 block text-xs text-muted-foreground">
            Budget cap
          </Label>
          <Input
            id="budget-max"
            type="number"
            inputMode="decimal"
            min="0"
            step="1"
            value={budgetMax}
            onChange={(e) => setBudgetMax(e.target.value)}
            placeholder="No limit"
            className="max-w-[10rem]"
          />
          <p className="mt-1.5 text-xs text-muted-foreground">Never auto-save anything priced above this.</p>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Require a size on file</p>
            <p className="text-xs text-muted-foreground">Only auto-save categories you&apos;ve set a size profile for.</p>
          </div>
          <Switch checked={onlyIfSizeExists} onCheckedChange={setOnlyIfSizeExists} />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm">Never save sold-out items</p>
            <p className="text-xs text-muted-foreground">Skip anything marked sold out or unavailable.</p>
          </div>
          <Switch checked={neverSaveSoldOut} onCheckedChange={setNeverSaveSoldOut} />
        </div>

        <div>
          <Label className="mb-2 block text-xs text-muted-foreground">Never auto-save on these sites</Label>
          <TagInput values={sites} onChange={setSites} placeholder="e.g. ebay.com" />
        </div>

        <div>
          <Label className="mb-2 block text-xs text-muted-foreground">Pause Auto Save</Label>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => pauseFor(24)}>
              24 hours
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={() => pauseFor(24 * 7)}>
              1 week
            </Button>
            {pausedUntil && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setPausedUntil(null)}>
                Clear
              </Button>
            )}
          </div>
        </div>
      </div>

      <Button onClick={handleSave} disabled={isPending} variant="outline" className="w-fit">
        {isPending ? "Saving…" : "Save Auto Save settings"}
      </Button>
    </div>
  );
}

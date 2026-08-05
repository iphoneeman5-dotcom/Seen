"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { updateDefaultSizes } from "@/lib/actions/profile";
import type { SizeCategory } from "@/types/database";

const CATEGORIES: { key: SizeCategory; label: string; placeholder: string }[] = [
  { key: "tops", label: "Tops", placeholder: "e.g. M" },
  { key: "bottoms", label: "Bottoms", placeholder: "e.g. 32x32" },
  { key: "dresses", label: "Dresses", placeholder: "e.g. 6" },
  { key: "shoes", label: "Shoes", placeholder: "e.g. 10" },
  { key: "outerwear", label: "Outerwear", placeholder: "e.g. L" },
  { key: "activewear", label: "Activewear", placeholder: "e.g. M" },
  { key: "general", label: "General fallback", placeholder: "Used when a category isn't listed above" },
];

export function DefaultSizes({ defaultSizes }: { defaultSizes: Partial<Record<SizeCategory, string>> }) {
  const [values, setValues] = useState<Partial<Record<SizeCategory, string>>>(defaultSizes ?? {});
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      try {
        await updateDefaultSizes(values);
        toast.success("Default sizes saved.");
      } catch {
        toast.error("Couldn't save default sizes.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        When the Seen extension auto-saves something you&apos;re shopping for and the page didn&apos;t have a
        size selected, it fills in your size from here.
      </p>
      <div className="grid grid-cols-2 gap-4">
        {CATEGORIES.map((c) => (
          <div key={c.key} className={c.key === "general" ? "col-span-2" : undefined}>
            <Label htmlFor={`size-${c.key}`} className="mb-1.5 block text-xs">
              {c.label}
            </Label>
            <Input
              id={`size-${c.key}`}
              value={values[c.key] ?? ""}
              placeholder={c.placeholder}
              onChange={(e) => setValues((prev) => ({ ...prev, [c.key]: e.target.value }))}
            />
          </div>
        ))}
      </div>
      <Button onClick={handleSave} disabled={isPending} variant="outline" className="w-fit">
        Save default sizes
      </Button>
    </div>
  );
}

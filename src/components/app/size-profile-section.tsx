"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { updateSizeProfile, deleteSizeProfileCategory, deleteBrandSize } from "@/lib/actions/size-profile";
import {
  useSizeProfileEditor,
  CategoryPicker,
  CategoryForms,
  BrandOverrides,
  buildPayload,
} from "@/components/onboarding/size-profile-editor";
import type { SizeProfile, BrandSize } from "@/types/database";

export function SizeProfileSection({
  initialSizeProfiles,
  initialBrandSizes,
}: {
  initialSizeProfiles: SizeProfile[];
  initialBrandSizes: BrandSize[];
}) {
  const editor = useSizeProfileEditor(initialSizeProfiles, initialBrandSizes);
  const [isPending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      try {
        const payload = buildPayload(editor.selected, editor.categoryState, editor.brandRows);
        const removedCategories = editor.removedCategories();
        const removedBrandIds = editor.removedBrandIds();

        await Promise.all([
          updateSizeProfile(payload),
          ...removedCategories.map((c) => deleteSizeProfileCategory(c)),
          ...removedBrandIds.map((id) => deleteBrandSize(id)),
        ]);
        toast.success("Size profile saved.");
      } catch {
        toast.error("Couldn't save your size profile.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Powers Smart Size Matching when Seen detects something you could save. Nothing here is shared — it&apos;s
        private to your account.
      </p>

      <CategoryPicker selected={editor.selected} onToggle={editor.toggleCategory} />

      <div className="flex flex-col gap-4">
        <CategoryForms selected={editor.selected} categoryState={editor.categoryState} onUpdate={editor.updateCategory} />
      </div>

      {editor.selected.length > 0 && (
        <BrandOverrides
          rows={editor.brandRows}
          onAdd={editor.addBrandRow}
          onUpdate={editor.updateBrandRow}
          onRemove={editor.removeBrandRow}
        />
      )}

      <Button onClick={handleSave} disabled={isPending} variant="outline" className="w-fit">
        {isPending ? "Saving…" : "Save size profile"}
      </Button>
    </div>
  );
}

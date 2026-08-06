"use client";

import Image from "next/image";
import { toast } from "sonner";
import { Copy } from "lucide-react";
import { deleteItem } from "@/lib/actions/items";
import { formatPrice } from "@/lib/utils";
import type { Item } from "@/types/database";

/**
 * The "premium toast with item details + undo" save confirmation. Renders
 * the saved item's thumbnail, title, and price with a one-tap Undo that
 * deletes the just-created row — used everywhere an item is saved from
 * inside the app (upload dialog today; camera capture / paste-to-save
 * later reuse this same helper).
 */
export function showSaveConfirmation(item: Item) {
  toast.custom(
    (t) => (
      <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-popover p-3 pr-4 shadow-lg">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-secondary">
          <Image
            src={item.image_url}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
            placeholder={item.blur_data_url ? "blur" : undefined}
            blurDataURL={item.blur_data_url ?? undefined}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{item.title || "Saved to your closet"}</p>
          <p className="text-xs text-muted-foreground">
            {item.price != null ? formatPrice(item.price) : "Seen is analyzing it now"}
          </p>
        </div>
        <button
          type="button"
          onClick={async () => {
            toast.dismiss(t);
            try {
              await deleteItem(item.id);
              toast.success("Removed.");
            } catch {
              toast.error("Couldn't undo — try deleting it from your closet.");
            }
          }}
          className="shrink-0 rounded-full px-3 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
        >
          Undo
        </button>
      </div>
    ),
    { duration: 6000 }
  );
}

/** Shown instead of the confirmation above when the save pipeline matched
 * an item already in the user's closet — nothing new was created. */
export function showDuplicateNotice(item: Item) {
  toast.custom(
    (t) => (
      <div className="flex w-full items-center gap-3 rounded-2xl border border-border bg-popover p-3 pr-4 shadow-lg">
        <div className="relative size-12 shrink-0 overflow-hidden rounded-xl bg-secondary">
          <Image
            src={item.image_url}
            alt=""
            fill
            sizes="48px"
            className="object-cover"
            placeholder={item.blur_data_url ? "blur" : undefined}
            blurDataURL={item.blur_data_url ?? undefined}
          />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">Already in your closet</p>
          <p className="truncate text-xs text-muted-foreground">{item.title || "Saved previously"}</p>
        </div>
        <button
          type="button"
          onClick={() => toast.dismiss(t)}
          aria-label="Dismiss"
          className="flex size-6 shrink-0 items-center justify-center rounded-full bg-secondary text-muted-foreground transition-colors hover:text-foreground"
        >
          <Copy className="size-3" />
        </button>
      </div>
    ),
    { duration: 5000 }
  );
}

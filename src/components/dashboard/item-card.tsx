"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { Heart, MoreHorizontal, FolderInput, Trash2, Archive, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { cn, formatPrice } from "@/lib/utils";
import { toggleFavorite, archiveItem, deleteItem, moveItemToCollection } from "@/lib/actions/items";
import type { Item, Collection } from "@/types/database";

export function ItemCard({
  item,
  collections,
  selectable,
  selected,
  onSelectChange,
  onClick,
}: {
  item: Item;
  collections: Collection[];
  selectable?: boolean;
  selected?: boolean;
  onSelectChange?: (checked: boolean) => void;
  onClick?: () => void;
}) {
  const [favorite, setFavorite] = useState(item.is_favorite);
  const [isPending, startTransition] = useTransition();

  function handleFavorite(e: React.MouseEvent) {
    e.stopPropagation();
    const next = !favorite;
    setFavorite(next);
    startTransition(async () => {
      try {
        await toggleFavorite(item.id, next);
      } catch {
        setFavorite(!next);
        toast.error("Couldn't update favorite.");
      }
    });
  }

  return (
    <ContextMenu>
      <ContextMenuTrigger asChild>
        <motion.div
          layout
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          whileHover={{ y: -3 }}
          transition={{ duration: 0.25 }}
          onClick={onClick}
          className="group relative mb-4 break-inside-avoid cursor-pointer overflow-hidden rounded-2xl bg-muted"
        >
          {selectable && (
            <div className="absolute top-3 left-3 z-10" onClick={(e) => e.stopPropagation()}>
              <Checkbox
                checked={selected}
                onCheckedChange={(v) => onSelectChange?.(v === true)}
                className="border-white bg-white/80 backdrop-blur"
              />
            </div>
          )}

          <button
            onClick={handleFavorite}
            disabled={isPending}
            className="absolute top-3 right-3 z-10 rounded-full bg-black/30 p-2 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100 data-[favorite=true]:opacity-100"
            data-favorite={favorite}
            aria-label={favorite ? "Remove favorite" : "Add favorite"}
          >
            <Heart className={cn("size-4 text-white transition-colors", favorite && "fill-brand text-brand")} />
          </button>

          <Image
            src={item.image_url}
            alt={item.title ?? "Saved item"}
            width={item.width ?? 480}
            height={item.height ?? 640}
            placeholder={item.blur_data_url ? "blur" : "empty"}
            blurDataURL={item.blur_data_url ?? undefined}
            className="w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          />

          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent p-3 pt-8 opacity-0 transition-opacity group-hover:opacity-100">
            <p className="truncate text-sm font-medium text-white">
              {item.title ?? "Untitled item"}
            </p>
            <div className="mt-1 flex items-center gap-2 text-xs text-white/80">
              {item.brand && <span className="truncate">{item.brand}</span>}
              {item.price != null && <span>{formatPrice(item.price, item.currency ?? "USD")}</span>}
              {item.size && <span>Size {item.size}</span>}
            </div>
          </div>

          {!item.ai_processed_at && (
            <Badge variant="secondary" className="absolute bottom-3 left-3 z-10 gap-1.5">
              <span className="size-1.5 animate-pulse rounded-full bg-brand" />
              Analyzing
            </Badge>
          )}
        </motion.div>
      </ContextMenuTrigger>

      <ContextMenuContent className="w-56">
        <ContextMenuItem onClick={handleFavorite}>
          <Heart className={cn("size-4", favorite && "fill-brand text-brand")} />
          {favorite ? "Remove favorite" : "Add to favorites"}
        </ContextMenuItem>
        {item.source_url && (
          <ContextMenuItem onClick={() => window.open(item.source_url!, "_blank")}>
            <ExternalLink className="size-4" />
            Open source
          </ContextMenuItem>
        )}
        <ContextMenuSub>
          <ContextMenuSubTrigger>
            <FolderInput className="size-4" />
            Move to collection
          </ContextMenuSubTrigger>
          <ContextMenuSubContent>
            <ContextMenuItem onClick={() => startTransition(() => moveItemToCollection(item.id, null))}>
              No collection
            </ContextMenuItem>
            {collections.map((c) => (
              <ContextMenuItem key={c.id} onClick={() => startTransition(() => moveItemToCollection(item.id, c.id))}>
                {c.name}
              </ContextMenuItem>
            ))}
          </ContextMenuSubContent>
        </ContextMenuSub>
        <ContextMenuSeparator />
        <ContextMenuItem onClick={() => startTransition(() => archiveItem(item.id))}>
          <Archive className="size-4" />
          Archive
        </ContextMenuItem>
        <ContextMenuItem
          variant="destructive"
          onClick={() =>
            startTransition(async () => {
              await deleteItem(item.id);
              toast.success("Item deleted.");
            })
          }
        >
          <Trash2 className="size-4" />
          Delete
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}

export function ItemCardMenuButton() {
  return (
    <button className="rounded-full p-1.5 hover:bg-accent" aria-label="More options">
      <MoreHorizontal className="size-4" />
    </button>
  );
}

"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion } from "framer-motion";
import { toast } from "sonner";
import {
  ChevronLeft,
  Heart,
  ExternalLink,
  Archive,
  Trash2,
  ArchiveRestore,
  Bell,
  BellOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ItemCard } from "@/components/dashboard/item-card";
import { fadeUp } from "@/lib/motion";
import { cn, formatPrice, capitalize, formatRelativeDate } from "@/lib/utils";
import {
  toggleFavorite,
  archiveItem,
  unarchiveItem,
  deleteItem,
  moveItemToCollection,
  updateItemNotes,
} from "@/lib/actions/items";
import { followItem, unfollowItem } from "@/lib/actions/follows";
import type { Item, Collection, Follow } from "@/types/database";

export function ItemDetailView({
  item,
  collections,
  similarItems,
  initialFollow,
}: {
  item: Item;
  collections: Collection[];
  similarItems: (Item & { similarity: number })[];
  initialFollow: Follow | null;
}) {
  const router = useRouter();
  const [favorite, setFavorite] = useState(item.is_favorite);
  const [archived, setArchived] = useState(item.is_archived);
  const [following, setFollowing] = useState(!!initialFollow);
  const [notes, setNotes] = useState(item.notes ?? "");
  const [notesDirty, setNotesDirty] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleFavorite() {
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

  function handleArchiveToggle() {
    const next = !archived;
    setArchived(next);
    startTransition(async () => {
      try {
        if (next) {
          await archiveItem(item.id);
          toast.success("Archived.");
        } else {
          await unarchiveItem(item.id);
          toast.success("Restored.");
        }
      } catch {
        setArchived(!next);
        toast.error("Couldn't update item.");
      }
    });
  }

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteItem(item.id);
        toast.success("Item deleted.");
        router.push("/dashboard");
      } catch {
        toast.error("Couldn't delete item.");
        setDeleteOpen(false);
      }
    });
  }

  function handleSaveNotes() {
    startTransition(async () => {
      try {
        await updateItemNotes(item.id, notes);
        setNotesDirty(false);
        toast.success("Note saved.");
      } catch {
        toast.error("Couldn't save note.");
      }
    });
  }

  function handleCollectionChange(value: string) {
    startTransition(async () => {
      try {
        await moveItemToCollection(item.id, value === "none" ? null : value);
        toast.success("Moved.");
      } catch {
        toast.error("Couldn't move item.");
      }
    });
  }

  function handleFollowToggle() {
    const next = !following;
    setFollowing(next);
    startTransition(async () => {
      try {
        if (next) {
          await followItem(item.id, { trackPrice: true, trackStock: true });
          toast.success("Tracking price & stock — you'll get notified on any real change.");
        } else {
          await unfollowItem(item.id);
          toast.success("Stopped tracking.");
        }
      } catch {
        setFollowing(!next);
        toast.error("Couldn't update tracking.");
      }
    });
  }

  const hasDiscount = item.original_price != null && item.price != null && item.original_price > item.price;

  return (
    <motion.div initial="hidden" animate="visible" variants={fadeUp} className="mx-auto max-w-5xl">
      <button
        onClick={() => router.back()}
        className="mb-5 flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Back
      </button>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="relative overflow-hidden rounded-3xl bg-muted lg:sticky lg:top-6 lg:self-start">
          <Image
            src={item.image_url}
            alt={item.title ?? "Saved item"}
            width={item.width ?? 800}
            height={item.height ?? 1000}
            placeholder={item.blur_data_url ? "blur" : "empty"}
            blurDataURL={item.blur_data_url ?? undefined}
            className="w-full object-cover"
            sizes="(max-width: 1024px) 100vw, 640px"
            priority
          />
          <button
            onClick={handleFavorite}
            disabled={isPending}
            aria-label={favorite ? "Remove favorite" : "Add favorite"}
            className="absolute top-4 right-4 rounded-full bg-black/30 p-2.5 backdrop-blur transition-transform hover:scale-105"
          >
            <Heart className={cn("size-5 text-white transition-colors", favorite && "fill-brand text-brand")} />
          </button>
          {!item.ai_processed_at && (
            <Badge variant="secondary" className="absolute bottom-4 left-4 gap-1.5">
              <span className="size-1.5 animate-pulse rounded-full bg-brand" />
              Analyzing
            </Badge>
          )}
          {archived && (
            <Badge variant="secondary" className="absolute top-4 left-4">
              Archived
            </Badge>
          )}
        </div>

        <div className="flex flex-col gap-6">
          <div>
            {item.brand && <p className="text-sm font-medium text-brand">{item.brand}</p>}
            <h1 className="font-display text-3xl italic leading-tight">{item.title || "Untitled item"}</h1>

            <div className="mt-3 flex items-baseline gap-2">
              {item.price != null && (
                <span className="text-2xl font-medium">{formatPrice(item.price, item.currency ?? "USD")}</span>
              )}
              {hasDiscount && (
                <>
                  <span className="text-sm text-muted-foreground line-through">
                    {formatPrice(item.original_price, item.currency ?? "USD")}
                  </span>
                  {item.discount_percent != null && (
                    <Badge className="bg-brand text-brand-foreground">-{item.discount_percent}%</Badge>
                  )}
                </>
              )}
              {item.price == null && item.price_estimate_low != null && item.price_estimate_high != null && (
                <span className="text-lg text-muted-foreground">
                  Est. {formatPrice(item.price_estimate_low, item.currency ?? "USD")}–
                  {formatPrice(item.price_estimate_high, item.currency ?? "USD")}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {item.category && <Badge variant="outline">{capitalize(item.category)}</Badge>}
            {item.subcategory && <Badge variant="outline">{capitalize(item.subcategory)}</Badge>}
            {item.size && <Badge variant="outline">Size {item.size}</Badge>}
            {item.color && (
              <Badge variant="outline" className="gap-1.5">
                {item.color_hex && (
                  <span
                    className="size-2.5 rounded-full border border-border"
                    style={{ backgroundColor: item.color_hex }}
                  />
                )}
                {capitalize(item.color)}
              </Badge>
            )}
            {item.material && <Badge variant="outline">{capitalize(item.material)}</Badge>}
            {item.pattern && <Badge variant="outline">{capitalize(item.pattern)}</Badge>}
            {item.gender && item.gender !== "unknown" && <Badge variant="outline">{capitalize(item.gender)}</Badge>}
          </div>

          {item.description && <p className="text-sm leading-relaxed text-muted-foreground">{item.description}</p>}

          {(item.store_name || item.source_url) && (
            <div className="flex items-center justify-between rounded-2xl bg-secondary/60 p-4">
              <div>
                <p className="text-sm font-medium">{item.store_name || "Source"}</p>
                <p className="text-xs text-muted-foreground">Saved {formatRelativeDate(item.created_at)}</p>
              </div>
              {item.source_url && (
                <Button variant="outline" size="sm" asChild>
                  <a href={item.source_url} target="_blank" rel="noopener noreferrer" className="gap-1.5">
                    Open source
                    <ExternalLink className="size-3.5" />
                  </a>
                </Button>
              )}
            </div>
          )}

          {item.source_url && (
            <div className="flex items-center justify-between rounded-2xl bg-secondary/60 p-4">
              <div className="flex items-center gap-3">
                {following ? (
                  <Bell className="size-4 text-brand" strokeWidth={1.75} />
                ) : (
                  <BellOff className="size-4 text-muted-foreground" strokeWidth={1.75} />
                )}
                <div>
                  <p className="text-sm font-medium">Track price & stock</p>
                  <p className="text-xs text-muted-foreground">
                    {following ? "Watching this page for real changes." : "Get notified on a price drop or restock."}
                  </p>
                </div>
              </div>
              <Switch checked={following} onCheckedChange={handleFollowToggle} disabled={isPending} />
            </div>
          )}

          <div>
            <label className="mb-2 block text-xs font-medium text-muted-foreground">Collection</label>
            <Select
              defaultValue={item.collection_id ?? "none"}
              onValueChange={handleCollectionChange}
              disabled={isPending}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder="No collection" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No collection</SelectItem>
                {collections.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    {c.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div>
            <label htmlFor="item-notes" className="mb-2 block text-xs font-medium text-muted-foreground">
              Notes
            </label>
            <Textarea
              id="item-notes"
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                setNotesDirty(true);
              }}
              placeholder="Fit notes, styling ideas, why you saved it…"
              rows={3}
            />
            {notesDirty && (
              <Button size="sm" variant="outline" className="mt-2" onClick={handleSaveNotes} disabled={isPending}>
                Save note
              </Button>
            )}
          </div>

          <div className="flex flex-wrap gap-2 border-t border-border pt-5">
            <Button variant="outline" size="sm" onClick={handleFavorite} disabled={isPending} className="gap-1.5">
              <Heart className={cn("size-4", favorite && "fill-brand text-brand")} />
              {favorite ? "Favorited" : "Favorite"}
            </Button>
            <Button variant="outline" size="sm" onClick={handleArchiveToggle} disabled={isPending} className="gap-1.5">
              {archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
              {archived ? "Restore" : "Archive"}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDeleteOpen(true)}
              disabled={isPending}
              className="ml-auto gap-1.5 text-destructive hover:text-destructive"
            >
              <Trash2 className="size-4" />
              Delete
            </Button>
          </div>
        </div>
      </div>

      {similarItems.length > 0 && (
        <div className="mt-14">
          <h2 className="mb-4 font-display text-xl italic">More like this</h2>
          <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
            {similarItems.map((similar) => (
              <ItemCard
                key={similar.id}
                item={similar}
                collections={collections}
                onClick={() => router.push(`/item/${similar.id}`)}
              />
            ))}
          </div>
        </div>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this item?</DialogTitle>
            <DialogDescription>This removes it from your closet and every collection. This can&apos;t be undone.</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isPending}>
              {isPending ? "Deleting…" : "Delete"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}

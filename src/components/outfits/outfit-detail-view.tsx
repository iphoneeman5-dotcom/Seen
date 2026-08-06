"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { toast } from "sonner";
import { ChevronLeft, Sparkles, Trash2, X, Plus, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { capitalize } from "@/lib/utils";
import { deleteOutfit, removeItemFromOutfit, addItemToOutfit, updateOutfit } from "@/lib/actions/outfits";
import type { Outfit, Item } from "@/types/database";

const ROLE_ORDER = ["outerwear", "dress", "top", "bottom", "shoes", "bag", "accessory"];

export function OutfitDetailView({
  outfit,
  outfitItems,
  availableToAdd,
}: {
  outfit: Outfit;
  outfitItems: { item: Item; role: string | null }[];
  availableToAdd: Item[];
}) {
  const router = useRouter();
  const [items, setItems] = useState(outfitItems);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState(outfit.name);
  const [occasion, setOccasion] = useState(outfit.occasion ?? "");
  const [isPending, startTransition] = useTransition();

  const sorted = [...items].sort((a, b) => {
    const ai = a.role ? ROLE_ORDER.indexOf(a.role) : 99;
    const bi = b.role ? ROLE_ORDER.indexOf(b.role) : 99;
    return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
  });

  function handleDelete() {
    startTransition(async () => {
      try {
        await deleteOutfit(outfit.id);
        // deleteOutfit redirects on success and never returns here.
      } catch {
        toast.error("Couldn't delete outfit.");
        setDeleteOpen(false);
      }
    });
  }

  function handleRemoveItem(itemId: string) {
    setItems((prev) => prev.filter((i) => i.item.id !== itemId));
    startTransition(async () => {
      try {
        await removeItemFromOutfit(outfit.id, itemId);
      } catch {
        toast.error("Couldn't remove item.");
        router.refresh();
      }
    });
  }

  function handleAddItem(item: Item) {
    setItems((prev) => [...prev, { item, role: null }]);
    setAddOpen(false);
    startTransition(async () => {
      try {
        await addItemToOutfit(outfit.id, item.id, null);
      } catch {
        toast.error("Couldn't add item.");
        router.refresh();
      }
    });
  }

  function handleSaveEdit() {
    startTransition(async () => {
      try {
        await updateOutfit(outfit.id, { name: name.trim() || outfit.name, occasion: occasion.trim() || null });
        toast.success("Outfit updated.");
        setEditOpen(false);
      } catch {
        toast.error("Couldn't update outfit.");
      }
    });
  }

  const remainingToAdd = availableToAdd.filter((i) => !items.some((oi) => oi.item.id === i.id));

  return (
    <div className="mx-auto max-w-3xl">
      <button
        onClick={() => router.back()}
        className="mb-5 flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Back
      </button>

      <div className="mb-6 flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            {outfit.is_ai_generated && <Sparkles className="size-4 text-brand" />}
            <h1 className="font-display text-3xl italic">{outfit.name}</h1>
          </div>
          {outfit.occasion && (
            <Badge variant="outline" className="mt-2">
              {capitalize(outfit.occasion)}
            </Badge>
          )}
          {outfit.description && <p className="mt-3 max-w-lg text-sm text-muted-foreground">{outfit.description}</p>}
        </div>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} className="gap-1.5">
            <Pencil className="size-3.5" />
            Edit
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setDeleteOpen(true)}
            className="gap-1.5 text-destructive hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <p className="py-16 text-center text-sm text-muted-foreground">
          This outfit has no items left. Add some, or delete it.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
          {sorted.map(({ item, role }) => (
            <div key={item.id} className="group relative overflow-hidden rounded-2xl bg-muted">
              <button
                onClick={() => handleRemoveItem(item.id)}
                disabled={isPending}
                aria-label="Remove from outfit"
                className="absolute top-2 right-2 z-10 rounded-full bg-black/40 p-1.5 opacity-0 backdrop-blur transition-opacity group-hover:opacity-100"
              >
                <X className="size-3.5 text-white" />
              </button>
              <Link href={`/item/${item.id}`}>
                <Image
                  src={item.image_url}
                  alt={item.title ?? ""}
                  width={item.width ?? 400}
                  height={item.height ?? 500}
                  placeholder={item.blur_data_url ? "blur" : "empty"}
                  blurDataURL={item.blur_data_url ?? undefined}
                  className="w-full object-cover"
                  sizes="(max-width: 640px) 50vw, 33vw"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent p-2.5 pt-8">
                  {role && (
                    <Badge variant="secondary" className="mb-1 text-[10px] capitalize">
                      {role}
                    </Badge>
                  )}
                  <p className="truncate text-xs font-medium text-white">{item.title || "Untitled item"}</p>
                </div>
              </Link>
            </div>
          ))}

          {remainingToAdd.length > 0 && (
            <button
              onClick={() => setAddOpen(true)}
              className="flex aspect-[4/5] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-border text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground"
            >
              <Plus className="size-5" />
              <span className="text-xs font-medium">Add item</span>
            </button>
          )}
        </div>
      )}

      <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this outfit?</DialogTitle>
            <DialogDescription>
              This deletes the outfit itself — the items in it stay in your closet. This can&apos;t be undone.
            </DialogDescription>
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit outfit</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Outfit name" />
            <Input value={occasion} onChange={(e) => setOccasion(e.target.value)} placeholder="Occasion (optional)" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditOpen(false)} disabled={isPending}>
              Cancel
            </Button>
            <Button onClick={handleSaveEdit} disabled={isPending}>
              {isPending ? "Saving…" : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add an item</DialogTitle>
          </DialogHeader>
          <div className="grid max-h-80 grid-cols-4 gap-2 overflow-y-auto">
            {remainingToAdd.map((item) => (
              <button
                key={item.id}
                onClick={() => handleAddItem(item)}
                className="relative aspect-square overflow-hidden rounded-lg transition-opacity hover:opacity-80"
              >
                <Image src={item.image_url} alt={item.title ?? ""} fill className="object-cover" sizes="80px" />
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

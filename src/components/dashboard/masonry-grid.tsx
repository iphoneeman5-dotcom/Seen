"use client";

import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import { ItemCard } from "@/components/dashboard/item-card";
import { BulkToolbar } from "@/components/dashboard/bulk-toolbar";
import { CollectionDropChips } from "@/components/dashboard/collection-drop-chips";
import { Skeleton } from "@/components/ui/skeleton";
import { bulkDeleteItems, bulkMoveItems, moveItemToCollection } from "@/lib/actions/items";
import type { Item, Collection } from "@/types/database";

export function MasonryGrid({
  initialItems,
  collections,
  filter,
  emptyState,
}: {
  initialItems: Item[];
  collections: Collection[];
  filter?: { collectionId?: string; favorites?: boolean };
  emptyState?: React.ReactNode;
}) {
  const [items, setItems] = useState(initialItems);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialItems.length >= 30);
  const [loading, setLoading] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();
  const router = useRouter();
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setItems(initialItems);
    setPage(1);
    setHasMore(initialItems.length >= 30);
  }, [initialItems]);

  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !loading) loadMore();
      },
      { rootMargin: "400px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, loading, page]);

  async function loadMore() {
    setLoading(true);
    try {
      const params = new URLSearchParams({ page: String(page) });
      if (filter?.collectionId) params.set("collectionId", filter.collectionId);
      if (filter?.favorites) params.set("favorites", "1");

      const res = await fetch(`/api/items?${params.toString()}`);
      const data = await res.json();
      setItems((prev) => [...prev, ...data.items]);
      setHasMore(data.hasMore);
      setPage((p) => p + 1);
    } catch {
      toast.error("Couldn't load more items.");
    } finally {
      setLoading(false);
    }
  }

  const selectedItems = useMemo(() => items.filter((i) => selected.has(i.id)), [items, selected]);

  function toggleSelect(id: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function handleDrop(collectionId: string | null) {
    if (!draggingId) return;
    const id = draggingId;
    setDraggingId(null);
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, collection_id: collectionId } : i)));
    startTransition(async () => {
      try {
        await moveItemToCollection(id, collectionId);
        toast.success("Moved.");
      } catch {
        toast.error("Couldn't move item.");
      }
    });
  }

  if (items.length === 0) {
    return emptyState ?? (
      <div className="flex flex-col items-center justify-center py-32 text-center text-muted-foreground">
        <p>Nothing here yet.</p>
      </div>
    );
  }

  return (
    <div>
      <CollectionDropChips
        collections={collections}
        active={draggingId !== null}
        onDrop={handleDrop}
      />

      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">{items.length} items</p>
        <button
          className="text-sm font-medium text-muted-foreground hover:text-foreground"
          onClick={() => {
            setSelectMode((v) => !v);
            setSelected(new Set());
          }}
        >
          {selectMode ? "Done" : "Select"}
        </button>
      </div>

      <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
        <AnimatePresence>
          {items.map((item) => (
            <div
              key={item.id}
              draggable={!selectMode}
              onDragStart={() => setDraggingId(item.id)}
              onDragEnd={() => setDraggingId(null)}
            >
              <ItemCard
                item={item}
                collections={collections}
                selectable={selectMode}
                selected={selected.has(item.id)}
                onSelectChange={(checked) => toggleSelect(item.id, checked)}
                onClick={
                  selectMode ? () => toggleSelect(item.id, !selected.has(item.id)) : () => router.push(`/item/${item.id}`)
                }
              />
            </div>
          ))}
        </AnimatePresence>
      </div>

      {loading && (
        <div className="mt-4 columns-2 gap-4 sm:columns-3 lg:columns-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="mb-4 aspect-[3/4] w-full break-inside-avoid" />
          ))}
        </div>
      )}

      <div ref={sentinelRef} className="h-px" />

      <BulkToolbar
        count={selected.size}
        collections={collections}
        onClear={() => setSelected(new Set())}
        onDelete={() =>
          startTransition(async () => {
            const ids = selectedItems.map((i) => i.id);
            setItems((prev) => prev.filter((i) => !selected.has(i.id)));
            setSelected(new Set());
            await bulkDeleteItems(ids);
            toast.success(`Deleted ${ids.length} item${ids.length === 1 ? "" : "s"}.`);
          })
        }
        onMove={(collectionId) =>
          startTransition(async () => {
            const ids = selectedItems.map((i) => i.id);
            setItems((prev) =>
              prev.map((i) => (selected.has(i.id) ? { ...i, collection_id: collectionId } : i))
            );
            setSelected(new Set());
            await bulkMoveItems(ids, collectionId);
            toast.success("Moved.");
          })
        }
      />
    </div>
  );
}

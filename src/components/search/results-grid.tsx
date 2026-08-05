"use client";

import { ItemCard } from "@/components/dashboard/item-card";
import type { Item, Collection } from "@/types/database";

export function ResultsGrid({ items, collections }: { items: Item[]; collections: Collection[] }) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-center text-muted-foreground">
        <p>No matches. Try a different search or filter.</p>
      </div>
    );
  }

  return (
    <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
      {items.map((item) => (
        <ItemCard key={item.id} item={item} collections={collections} />
      ))}
    </div>
  );
}

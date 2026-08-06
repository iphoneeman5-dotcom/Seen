"use client";

import Link from "next/link";
import Image from "next/image";
import { Sparkles, Shirt } from "lucide-react";
import { CreateOutfitDialog } from "@/components/outfits/create-outfit-dialog";
import { Badge } from "@/components/ui/badge";
import type { Outfit, Item } from "@/types/database";

export function OutfitsView({
  outfits,
  previewsByOutfit,
  countByOutfit,
  closetItems,
}: {
  outfits: Outfit[];
  previewsByOutfit: Record<string, Item[]>;
  countByOutfit: Record<string, number>;
  closetItems: Item[];
}) {
  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl italic">Outfits</h1>
          <p className="text-sm text-muted-foreground">Full looks, styled from what you already own.</p>
        </div>
        <CreateOutfitDialog closetItems={closetItems} />
      </div>

      {outfits.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 py-32 text-center text-muted-foreground">
          <Shirt className="size-8" strokeWidth={1.25} />
          <p>No outfits yet — let Seen style one from your closet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {outfits.map((outfit) => {
            const preview = previewsByOutfit[outfit.id] ?? [];
            const count = countByOutfit[outfit.id] ?? 0;
            return (
              <Link
                key={outfit.id}
                href={`/outfits/${outfit.id}`}
                className="group block overflow-hidden rounded-2xl border border-border transition-shadow hover:shadow-md"
              >
                <div className="grid aspect-square grid-cols-2 gap-0.5 bg-muted">
                  {preview.length ? (
                    preview.map((item) => (
                      <div key={item.id} className="relative overflow-hidden bg-secondary">
                        <Image
                          src={item.image_url}
                          alt=""
                          fill
                          sizes="(max-width: 640px) 25vw, 12vw"
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 flex items-center justify-center text-muted-foreground">
                      <Shirt className="size-6" strokeWidth={1.25} />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <div className="flex items-center gap-1.5">
                    {outfit.is_ai_generated && <Sparkles className="size-3 shrink-0 text-brand" />}
                    <p className="truncate text-sm font-medium">{outfit.name}</p>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5">
                    {outfit.occasion && (
                      <Badge variant="outline" className="text-[10px]">
                        {outfit.occasion}
                      </Badge>
                    )}
                    <p className="text-xs text-muted-foreground">
                      {count} item{count === 1 ? "" : "s"}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

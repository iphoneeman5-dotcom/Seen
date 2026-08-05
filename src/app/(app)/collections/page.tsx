import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { createClient } from "@/lib/supabase/server";
import { CreateCollectionDialog } from "@/components/dashboard/create-collection-dialog";
import { FolderHeart } from "lucide-react";

export const metadata: Metadata = { title: "Collections" };

export default async function CollectionsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetched as two plain queries (rather than a nested embed) so the
  // response shape stays simple and predictable — and each preview grid
  // only needs the 4 most recent items per collection anyway.
  const [{ data: collections }, { data: previewItems }] = await Promise.all([
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
    supabase
      .from("items")
      .select("id, collection_id, image_url")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .not("collection_id", "is", null)
      .order("created_at", { ascending: false })
      .limit(500),
  ]);

  const itemsByCollection = new Map<string, { id: string; image_url: string }[]>();
  const countByCollection = new Map<string, number>();
  for (const item of previewItems ?? []) {
    if (!item.collection_id) continue;
    countByCollection.set(item.collection_id, (countByCollection.get(item.collection_id) ?? 0) + 1);
    const bucket = itemsByCollection.get(item.collection_id) ?? [];
    if (bucket.length < 4) bucket.push({ id: item.id, image_url: item.image_url });
    itemsByCollection.set(item.collection_id, bucket);
  }

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl italic">Collections</h1>
          <p className="text-sm text-muted-foreground">Group items the way you think about them.</p>
        </div>
        <CreateCollectionDialog />
      </div>

      {!collections?.length ? (
        <div className="flex flex-col items-center justify-center gap-3 py-32 text-center text-muted-foreground">
          <FolderHeart className="size-8" strokeWidth={1.25} />
          <p>No collections yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {collections.map((c) => {
            const preview = itemsByCollection.get(c.id) ?? [];
            const count = countByCollection.get(c.id) ?? 0;
            return (
              <Link
                key={c.id}
                href={`/collections/${c.id}`}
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
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    ))
                  ) : (
                    <div className="col-span-2 flex items-center justify-center text-muted-foreground">
                      <FolderHeart className="size-6" strokeWidth={1.25} />
                    </div>
                  )}
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-medium">{c.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {count} item{count === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

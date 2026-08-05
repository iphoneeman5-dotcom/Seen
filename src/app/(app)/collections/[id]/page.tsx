import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MasonryGrid } from "@/components/dashboard/masonry-grid";
import { CollectionActions } from "@/components/dashboard/collection-actions";

export default async function CollectionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: collection } = await supabase
    .from("collections")
    .select("*")
    .eq("id", id)
    .eq("user_id", user!.id)
    .single();

  if (!collection) notFound();

  const [{ data: items }, { data: collections }] = await Promise.all([
    supabase
      .from("items")
      .select("*")
      .eq("user_id", user!.id)
      .eq("collection_id", id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .range(0, 29),
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
  ]);

  return (
    <div>
      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="font-display text-3xl italic">{collection.name}</h1>
          {collection.description && (
            <p className="text-sm text-muted-foreground">{collection.description}</p>
          )}
        </div>
        <CollectionActions collection={collection} />
      </div>
      <MasonryGrid
        initialItems={items ?? []}
        collections={collections ?? []}
        filter={{ collectionId: id }}
        emptyState={
          <div className="flex flex-col items-center justify-center py-32 text-center text-muted-foreground">
            <p>Nothing in this collection yet. Drag items here from your closet.</p>
          </div>
        }
      />
    </div>
  );
}

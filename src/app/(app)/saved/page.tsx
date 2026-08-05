import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { MasonryGrid } from "@/components/dashboard/masonry-grid";

export const metadata: Metadata = { title: "Favorites" };

export default async function SavedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: items }, { data: collections }] = await Promise.all([
    supabase
      .from("items")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .eq("is_favorite", true)
      .order("created_at", { ascending: false })
      .range(0, 29),
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl italic">Favorites</h1>
        <p className="text-sm text-muted-foreground">The pieces you keep coming back to.</p>
      </div>
      <MasonryGrid
        initialItems={items ?? []}
        collections={collections ?? []}
        filter={{ favorites: true }}
        emptyState={
          <div className="flex flex-col items-center justify-center py-32 text-center text-muted-foreground">
            <p>No favorites yet — tap the heart on anything you love.</p>
          </div>
        }
      />
    </div>
  );
}

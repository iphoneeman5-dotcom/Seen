import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { MasonryGrid } from "@/components/dashboard/masonry-grid";

export const metadata: Metadata = { title: "Closet" };

export default async function DashboardPage() {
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
      .order("created_at", { ascending: false })
      .range(0, 29),
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
  ]);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl italic">Your closet</h1>
        <p className="text-sm text-muted-foreground">Everything you&apos;ve saved, in one place.</p>
      </div>
      <MasonryGrid initialItems={items ?? []} collections={collections ?? []} />
    </div>
  );
}

import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { MasonryGrid } from "@/components/dashboard/masonry-grid";
import { DashboardEmptyState } from "@/components/dashboard/dashboard-empty-state";

export const metadata: Metadata = { title: "Closet" };

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [{ data: items }, { data: collections }, totalCount, weekCount, favoriteCount] = await Promise.all([
    supabase
      .from("items")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .range(0, 29),
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
    supabase.from("items").select("*", { count: "exact", head: true }).eq("user_id", user!.id).eq("is_archived", false),
    supabase
      .from("items")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .gte("created_at", weekAgo),
    supabase
      .from("items")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .eq("is_favorite", true),
  ]);

  const stats = [
    { label: "in your closet", value: totalCount.count ?? 0 },
    { label: "saved this week", value: weekCount.count ?? 0 },
    { label: "favorited", value: favoriteCount.count ?? 0 },
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl italic">Your closet</h1>
          <p className="text-sm text-muted-foreground">Everything you&apos;ve saved, in one place.</p>
        </div>
        {(totalCount.count ?? 0) > 0 && (
          <div className="flex gap-5">
            {stats.map((stat) => (
              <div key={stat.label} className="text-right">
                <p className="text-lg font-medium leading-none">{stat.value}</p>
                <p className="mt-1 text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
        )}
      </div>
      <MasonryGrid
        initialItems={items ?? []}
        collections={collections ?? []}
        emptyState={<DashboardEmptyState />}
      />
    </div>
  );
}

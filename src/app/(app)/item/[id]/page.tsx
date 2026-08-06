import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ItemDetailView } from "@/components/item/item-detail-view";
import type { Item } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: item } = await supabase.from("items").select("title, brand").eq("id", id).maybeSingle();
  if (!item) return { title: "Item" };
  return { title: [item.title, item.brand].filter(Boolean).join(" · ") || "Item" };
}

export default async function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: item } = await supabase
    .from("items")
    .select("*")
    .eq("id", id)
    .eq("user_id", user!.id)
    .maybeSingle();

  if (!item) notFound();

  const [{ data: collections }, { data: similar }, { data: follow }] = await Promise.all([
    supabase.from("collections").select("*").eq("user_id", user!.id).order("position"),
    supabase.rpc("search_items_similar", { p_item_id: id, p_limit: 8 }),
    supabase.from("follows").select("*").eq("item_id", id).eq("user_id", user!.id).maybeSingle(),
  ]);

  return (
    <ItemDetailView
      item={item as Item}
      collections={collections ?? []}
      similarItems={(similar ?? []) as (Item & { similarity: number })[]}
      initialFollow={follow ?? null}
    />
  );
}

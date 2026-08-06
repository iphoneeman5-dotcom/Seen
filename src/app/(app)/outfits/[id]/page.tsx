import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { OutfitDetailView } from "@/components/outfits/outfit-detail-view";
import type { Item } from "@/types/database";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: outfit } = await supabase.from("outfits").select("name").eq("id", id).maybeSingle();
  return { title: outfit?.name || "Outfit" };
}

export default async function OutfitDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: outfit } = await supabase
    .from("outfits")
    .select("*")
    .eq("id", id)
    .eq("user_id", user!.id)
    .maybeSingle();

  if (!outfit) notFound();

  const [{ data: outfitItemRows }, { data: closetItems }] = await Promise.all([
    supabase.from("outfit_items").select("outfit_id, item_id, role, position").eq("outfit_id", id).order("position"),
    supabase
      .from("items")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const itemIds = (outfitItemRows ?? []).map((r) => r.item_id);
  const { data: outfitItemsRaw } = itemIds.length
    ? await supabase.from("items").select("*").in("id", itemIds)
    : { data: [] };

  const itemsById = new Map((outfitItemsRaw ?? []).map((i) => [i.id, i]));
  const outfitItems = (outfitItemRows ?? [])
    .map((row) => {
      const item = itemsById.get(row.item_id) as Item | undefined;
      return item ? { item, role: row.role } : null;
    })
    .filter((v): v is { item: Item; role: string | null } => v !== null);

  const outfitItemIds = new Set(itemIds);
  const availableToAdd = (closetItems ?? []).filter((i) => !outfitItemIds.has(i.id));

  return <OutfitDetailView outfit={outfit} outfitItems={outfitItems} availableToAdd={availableToAdd} />;
}

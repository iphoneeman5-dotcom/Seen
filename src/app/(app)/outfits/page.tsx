import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { OutfitsView } from "@/components/outfits/outfits-view";
import type { Item } from "@/types/database";

export const metadata: Metadata = { title: "Outfits" };

export default async function OutfitsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const [{ data: outfits }, { data: closetItems }] = await Promise.all([
    supabase.from("outfits").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }),
    supabase
      .from("items")
      .select("*")
      .eq("user_id", user!.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(300),
  ]);

  const outfitIds = (outfits ?? []).map((o) => o.id);
  const { data: outfitItemRows } = outfitIds.length
    ? await supabase
        .from("outfit_items")
        .select("outfit_id, item_id, role, position")
        .in("outfit_id", outfitIds)
        .order("position")
    : { data: [] };

  const itemsById = new Map((closetItems ?? []).map((i) => [i.id, i]));
  const previewsByOutfit = new Map<string, Item[]>();
  const countByOutfit = new Map<string, number>();
  for (const row of outfitItemRows ?? []) {
    countByOutfit.set(row.outfit_id, (countByOutfit.get(row.outfit_id) ?? 0) + 1);
    const item = itemsById.get(row.item_id);
    if (!item) continue;
    const bucket = previewsByOutfit.get(row.outfit_id) ?? [];
    if (bucket.length < 4) bucket.push(item);
    previewsByOutfit.set(row.outfit_id, bucket);
  }

  return (
    <OutfitsView
      outfits={outfits ?? []}
      previewsByOutfit={Object.fromEntries(previewsByOutfit)}
      countByOutfit={Object.fromEntries(countByOutfit)}
      closetItems={closetItems ?? []}
    />
  );
}

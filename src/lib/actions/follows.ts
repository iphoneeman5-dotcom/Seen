"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function followItem(itemId: string, options: { trackPrice: boolean; trackStock: boolean }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { data: item } = await supabase.from("items").select("price, available_sizes").eq("id", itemId).single();

  const { error } = await supabase.from("follows").upsert(
    {
      user_id: user.id,
      item_id: itemId,
      track_price: options.trackPrice,
      track_stock: options.trackStock,
      last_known_price: item?.price ?? null,
      last_known_available_sizes: item?.available_sizes ?? [],
    },
    { onConflict: "user_id,item_id" }
  );
  if (error) throw new Error(error.message);
  revalidatePath(`/item/${itemId}`);
}

export async function unfollowItem(itemId: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { error } = await supabase.from("follows").delete().eq("item_id", itemId).eq("user_id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath(`/item/${itemId}`);
}

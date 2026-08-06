"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { generateOutfit, validateGeneratedOutfit, type ClosetItemSummary } from "@/lib/ai/generate-outfit";

export interface GenerateOutfitResult {
  outfitId: string | null;
  reasoning: string | null;
  error: string | null;
}

/**
 * Asks the AI stylist to build an outfit from the user's actual closet,
 * validates every returned item id is real and owned by the user, and
 * persists it as a normal outfit row (never an ephemeral, throwaway
 * suggestion) so it can be viewed, edited, or deleted like any other.
 */
export async function generateOutfitFromCloset(prompt: string): Promise<GenerateOutfitResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { outfitId: null, reasoning: null, error: "Not signed in." };

  const { data: items } = await supabase
    .from("items")
    .select("id, title, brand, category, subcategory, color")
    .eq("user_id", user.id)
    .eq("is_archived", false)
    .limit(300);

  const closet: ClosetItemSummary[] = items ?? [];
  if (closet.length === 0) {
    return { outfitId: null, reasoning: null, error: "Save a few items to your closet first." };
  }

  const generated = await generateOutfit(prompt, closet);
  if (!generated) {
    return {
      outfitId: null,
      reasoning: null,
      error: "AI styling isn't available right now — try building an outfit manually instead.",
    };
  }

  const validated = validateGeneratedOutfit(generated, closet);
  if (validated.items.length === 0) {
    return { outfitId: null, reasoning: validated.reasoning, error: null };
  }

  const { data: outfit, error: outfitError } = await supabase
    .from("outfits")
    .insert({
      user_id: user.id,
      name: validated.name,
      occasion: validated.occasion,
      description: validated.reasoning,
      cover_item_id: validated.items[0]?.itemId ?? null,
      is_ai_generated: true,
      generation_prompt: prompt || null,
    })
    .select()
    .single();

  if (outfitError || !outfit) {
    return { outfitId: null, reasoning: null, error: "Couldn't save the outfit." };
  }

  const { error: itemsError } = await supabase.from("outfit_items").insert(
    validated.items.map((item, index) => ({
      outfit_id: outfit.id,
      item_id: item.itemId,
      role: item.role,
      position: index,
    }))
  );

  if (itemsError) {
    await supabase.from("outfits").delete().eq("id", outfit.id);
    return { outfitId: null, reasoning: null, error: "Couldn't save the outfit's items." };
  }

  revalidatePath("/outfits");
  return { outfitId: outfit.id, reasoning: validated.reasoning, error: null };
}

/** Builds an outfit manually from items the person picked themselves — no
 * AI involved, so it always succeeds regardless of AI configuration. */
export async function createOutfitManually(
  name: string,
  occasion: string | null,
  itemIds: string[]
): Promise<GenerateOutfitResult> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { outfitId: null, reasoning: null, error: "Not signed in." };
  if (itemIds.length === 0) return { outfitId: null, reasoning: null, error: "Pick at least one item." };

  const { data: outfit, error: outfitError } = await supabase
    .from("outfits")
    .insert({
      user_id: user.id,
      name: name.trim() || "Untitled outfit",
      occasion: occasion?.trim() || null,
      cover_item_id: itemIds[0],
      is_ai_generated: false,
    })
    .select()
    .single();

  if (outfitError || !outfit) return { outfitId: null, reasoning: null, error: "Couldn't create outfit." };

  const { error: itemsError } = await supabase.from("outfit_items").insert(
    itemIds.map((itemId, index) => ({ outfit_id: outfit.id, item_id: itemId, role: null, position: index }))
  );

  if (itemsError) {
    await supabase.from("outfits").delete().eq("id", outfit.id);
    return { outfitId: null, reasoning: null, error: "Couldn't save the outfit's items." };
  }

  revalidatePath("/outfits");
  return { outfitId: outfit.id, reasoning: null, error: null };
}

export async function updateOutfit(outfitId: string, fields: { name?: string; occasion?: string | null }) {
  const supabase = await createClient();
  const { error } = await supabase.from("outfits").update(fields).eq("id", outfitId);
  if (error) throw new Error(error.message);
  revalidatePath("/outfits");
  revalidatePath(`/outfits/${outfitId}`);
}

export async function removeItemFromOutfit(outfitId: string, itemId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("outfit_items").delete().eq("outfit_id", outfitId).eq("item_id", itemId);
  if (error) throw new Error(error.message);
  revalidatePath(`/outfits/${outfitId}`);
}

export async function addItemToOutfit(outfitId: string, itemId: string, role: string | null) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("outfit_items")
    .select("*", { count: "exact", head: true })
    .eq("outfit_id", outfitId);
  const { error } = await supabase
    .from("outfit_items")
    .insert({ outfit_id: outfitId, item_id: itemId, role, position: count ?? 0 });
  if (error) throw new Error(error.message);
  revalidatePath(`/outfits/${outfitId}`);
}

export async function deleteOutfit(outfitId: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("outfits").delete().eq("id", outfitId);
  if (error) throw new Error(error.message);
  revalidatePath("/outfits");
  redirect("/outfits");
}

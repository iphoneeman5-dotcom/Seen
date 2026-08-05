"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function createCollection(name: string, description?: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { data, error } = await supabase
    .from("collections")
    .insert({ user_id: user.id, name: name.trim(), description: description?.trim() || null })
    .select()
    .single();

  if (error) throw new Error(error.message);
  revalidatePath("/collections");
  return data;
}

export async function renameCollection(id: string, name: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("collections").update({ name: name.trim() }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/collections");
}

export async function deleteCollection(id: string) {
  const supabase = await createClient();
  const { error } = await supabase.from("collections").delete().eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/collections");
  revalidatePath("/dashboard");
}

export async function toggleCollectionFavorite(id: string, favorite: boolean) {
  const supabase = await createClient();
  const { error } = await supabase.from("collections").update({ is_favorite: favorite }).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/collections");
}

export async function reorderCollections(orderedIds: string[]) {
  const supabase = await createClient();
  await Promise.all(
    orderedIds.map((id, position) => supabase.from("collections").update({ position }).eq("id", id))
  );
  revalidatePath("/collections");
}

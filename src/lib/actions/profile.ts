"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export async function updateProfile(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const fullName = (formData.get("fullName") as string | null)?.trim() || null;
  const username = (formData.get("username") as string | null)?.trim() || null;

  const { error } = await supabase
    .from("profiles")
    .update({ full_name: fullName, username })
    .eq("id", user.id);

  if (error) throw new Error(error.message);
  revalidatePath("/profile");
}

export async function updateTheme(theme: "light" | "dark" | "system") {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  await supabase.from("profiles").update({ theme }).eq("id", user.id);
  revalidatePath("/settings");
}

/**
 * Saves the user's default sizes, keyed by item category plus an optional
 * "general" fallback. Used to backfill the size on items the extension
 * auto-captures while shopping when the source page had no size selected.
 */
export async function updateDefaultSizes(sizes: Record<string, string>) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const cleaned = Object.fromEntries(
    Object.entries(sizes)
      .map(([key, value]) => [key, value?.trim() ?? ""])
      .filter(([, value]) => value.length > 0)
  );

  const { error } = await supabase.from("profiles").update({ default_sizes: cleaned }).eq("id", user.id);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

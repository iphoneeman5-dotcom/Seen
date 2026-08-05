"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

export async function completeOnboarding(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const username = (formData.get("username") as string | null)?.trim() || null;

  await supabase
    .from("profiles")
    .update({ onboarded: true, ...(username ? { username } : {}) })
    .eq("id", user.id);

  redirect("/dashboard");
}

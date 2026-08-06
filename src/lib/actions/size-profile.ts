"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { onboardingPayloadSchema, type OnboardingPayload, type OnboardingPayloadInput } from "@/lib/validation/size-profile";
import type { SizeProfileCategory } from "@/types/database";

async function upsertSizeData(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  payload: OnboardingPayload
) {
  if (payload.sizeProfiles.length > 0) {
    const rows = payload.sizeProfiles.map((p) => ({
      user_id: userId,
      category: p.category,
      region: p.region,
      size_label: p.sizeLabel || null,
      fit: p.fit,
      chest: p.chest ?? null,
      waist: p.waist ?? null,
      inseam: p.inseam ?? null,
      neck: p.neck ?? null,
      sleeve: p.sleeve ?? null,
    }));
    const { error } = await supabase.from("size_profiles").upsert(rows, { onConflict: "user_id,category" });
    if (error) throw new Error(error.message);
  }

  if (payload.brandSizes.length > 0) {
    const rows = payload.brandSizes.map((b) => ({
      user_id: userId,
      brand: b.brand,
      category: b.category,
      region: b.region,
      size_label: b.sizeLabel,
      note: b.note || null,
    }));
    const { error } = await supabase.from("brand_sizes").upsert(rows, { onConflict: "user_id,brand,category" });
    if (error) throw new Error(error.message);
  }
}

/**
 * Finishes onboarding: marks the profile onboarded, saves the username
 * (if provided), and persists whatever size data the user filled in — all
 * of it optional, since the whole size step is skippable per the brief.
 */
export async function completeOnboardingWithSizes(payload: OnboardingPayloadInput) {
  const parsed = onboardingPayloadSchema.parse(payload);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("profiles")
    .update({ onboarded: true, ...(parsed.username ? { username: parsed.username } : {}) })
    .eq("id", user.id);
  if (error) throw new Error(error.message);

  await upsertSizeData(supabase, user.id, parsed);

  redirect("/dashboard");
}

/**
 * Updates the size profile from Settings, after onboarding — no redirect,
 * just persists and revalidates. Same shape as onboarding so the wizard
 * component can be reused verbatim in both places.
 */
export async function updateSizeProfile(payload: OnboardingPayloadInput) {
  const parsed = onboardingPayloadSchema.parse(payload);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  await upsertSizeData(supabase, user.id, parsed);
  revalidatePath("/settings");
}

export async function deleteSizeProfileCategory(category: SizeProfileCategory) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { error } = await supabase
    .from("size_profiles")
    .delete()
    .eq("user_id", user.id)
    .eq("category", category);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

export async function deleteBrandSize(id: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { error } = await supabase.from("brand_sizes").delete().eq("user_id", user.id).eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

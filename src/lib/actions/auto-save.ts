"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { autoSaveSettingsSchema, type AutoSaveSettingsInput } from "@/lib/validation/auto-save";

/**
 * Full rule editor for Smart Auto Save — the counterpart to the
 * extension popup's simple on/off flip (PATCH /api/extension/auto-save-settings).
 * Both write the same `auto_save_settings` row, so a change here takes
 * effect for the extension the next time its cache refreshes (≤10 min,
 * or immediately after the popup is opened).
 */
export async function updateAutoSaveSettings(payload: AutoSaveSettingsInput) {
  const parsed = autoSaveSettingsSchema.parse(payload);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const { error } = await supabase.from("auto_save_settings").upsert(
    {
      user_id: user.id,
      enabled: parsed.enabled,
      category_allowlist: parsed.categoryAllowlist,
      brand_allowlist: parsed.brandAllowlist,
      budget_max: parsed.budgetMax,
      only_if_size_exists: parsed.onlyIfSizeExists,
      never_save_sold_out: parsed.neverSaveSoldOut,
      site_denylist: parsed.siteDenylist,
      paused_until: parsed.pausedUntil,
    },
    { onConflict: "user_id" }
  );

  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

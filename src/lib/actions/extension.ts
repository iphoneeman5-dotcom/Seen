"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { hashToken } from "@/lib/crypto";

/**
 * Issues a new long-lived token for the Chrome extension. The raw token
 * is only ever returned here — only its hash is persisted, so it must be
 * copied by the user immediately.
 */
export async function createExtensionToken(name: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not signed in.");

  const raw = `seen_${randomBytes(24).toString("hex")}`;

  const { error } = await supabase.from("extension_tokens").insert({
    user_id: user.id,
    token_hash: hashToken(raw),
    name: name.trim() || "Chrome Extension",
  });

  if (error) throw new Error(error.message);

  revalidatePath("/settings");
  return raw;
}

export async function revokeExtensionToken(id: string) {
  const supabase = await createClient();
  const { error } = await supabase
    .from("extension_tokens")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/settings");
}

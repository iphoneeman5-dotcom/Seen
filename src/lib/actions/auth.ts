"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}

/**
 * Permanently deletes the current user's account. `profiles` (and every
 * table that cascades from it — items, collections, size profiles, etc.)
 * is deleted automatically via `on delete cascade` from `auth.users`, so
 * removing the auth user is the single source of truth for account
 * deletion — see 0001_init.sql.
 */
export async function deleteAccount() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);

  if (error) {
    throw new Error(`Failed to delete account: ${error.message}`);
  }

  await supabase.auth.signOut();
  redirect("/");
}

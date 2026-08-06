import { createAdminClient } from "@/lib/supabase/admin";
import { hashToken } from "@/lib/crypto";

/**
 * Shared bearer-token auth for extension endpoints. The Chrome extension's
 * background service worker has no browser session for our app's origin,
 * so every extension-facing route authenticates via this long-lived token
 * (see src/lib/actions/extension.ts) instead of a Supabase session cookie.
 */
export async function authenticateExtensionRequest(request: Request) {
  const authHeader = request.headers.get("authorization");
  const token = authHeader?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return { error: "Missing extension token." as const, status: 401 as const };
  }

  const admin = createAdminClient();
  const tokenHash = hashToken(token);

  const { data: tokenRow } = await admin
    .from("extension_tokens")
    .select("id, user_id, revoked_at, expires_at")
    .eq("token_hash", tokenHash)
    .single();

  if (!tokenRow || tokenRow.revoked_at || new Date(tokenRow.expires_at) < new Date()) {
    return { error: "Invalid or expired token." as const, status: 401 as const };
  }

  return { admin, tokenRow };
}

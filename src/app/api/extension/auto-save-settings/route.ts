import { NextResponse } from "next/server";
import { authenticateExtensionRequest } from "@/lib/extension/auth";

/**
 * Lets the extension pull the user's real Smart Auto Save rules
 * (category/brand allowlists, budget cap, size requirement, site
 * denylist, pause state) instead of relying on a single local on/off
 * toggle. The background service worker caches this response and
 * evaluates every candidate page against it before ever auto-saving —
 * see extension/background.js `evaluateAutoSaveRules`.
 */
export async function GET(request: Request) {
  const auth = await authenticateExtensionRequest(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { admin, tokenRow } = auth;

  const [{ data: settings }, { data: sizeProfiles }] = await Promise.all([
    admin.from("auto_save_settings").select("*").eq("user_id", tokenRow.user_id).single(),
    admin.from("size_profiles").select("category").eq("user_id", tokenRow.user_id),
  ]);

  // No row yet (shouldn't normally happen — bootstrapped on profile
  // creation) — respond with the same hard-off default so the extension
  // never auto-saves for an account it can't confirm opted in.
  if (!settings) {
    return NextResponse.json({
      settings: {
        enabled: false,
        category_allowlist: [],
        brand_allowlist: [],
        budget_max: null,
        only_if_size_exists: false,
        never_save_sold_out: true,
        site_denylist: [],
        paused_until: null,
      },
      sizedCategories: [],
    });
  }

  return NextResponse.json({
    settings,
    sizedCategories: (sizeProfiles ?? []).map((p) => p.category),
  });
}

/**
 * Minimal write path for the extension popup's on/off switch. The full
 * rule editor (category/brand/budget/site/size filters) lives in the web
 * app's Settings page — this only ever flips the master `enabled` flag,
 * so a shopper can turn Smart Auto Save on or off without leaving the
 * page they're on.
 */
export async function PATCH(request: Request) {
  const auth = await authenticateExtensionRequest(request);
  if ("error" in auth) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }
  const { admin, tokenRow } = auth;

  let body: { enabled?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (typeof body.enabled !== "boolean") {
    return NextResponse.json({ error: "`enabled` must be a boolean." }, { status: 400 });
  }

  const { data: settings, error } = await admin
    .from("auto_save_settings")
    .upsert({ user_id: tokenRow.user_id, enabled: body.enabled }, { onConflict: "user_id" })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ settings });
}

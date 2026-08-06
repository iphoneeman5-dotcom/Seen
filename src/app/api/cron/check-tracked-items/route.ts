import { NextRequest, NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { checkFollowedItem } from "@/lib/tracking/check-item";

export const maxDuration = 300;

// Poll in small batches with a short pause between fetches so a large
// number of followed items doesn't hammer a single retailer's site or run
// past the function's time limit.
const BATCH_SIZE = 20;
const BATCH_PAUSE_MS = 500;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Scheduled job (see vercel.json) that re-checks every followed item's
 * source page for a real price or stock change and writes notifications
 * on genuine deltas only. Requires a bearer CRON_SECRET so this can't be
 * triggered by anyone who finds the URL.
 */
export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured." }, { status: 500 });
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();

  const { data: follows, error: followsError } = await admin
    .from("follows")
    .select("*")
    .or("track_price.eq.true,track_stock.eq.true");

  if (followsError) {
    return NextResponse.json({ error: followsError.message }, { status: 500 });
  }
  if (!follows?.length) {
    return NextResponse.json({ checked: 0, notificationsCreated: 0, skipped: 0 });
  }

  const itemIds = [...new Set(follows.map((f) => f.item_id))];
  const { data: items, error: itemsError } = await admin.from("items").select("*").in("id", itemIds);
  if (itemsError) {
    return NextResponse.json({ error: itemsError.message }, { status: 500 });
  }
  const itemsById = new Map((items ?? []).map((i) => [i.id, i]));

  let checked = 0;
  let skipped = 0;
  let notificationsCreated = 0;
  const errors: string[] = [];

  for (let i = 0; i < follows.length; i += BATCH_SIZE) {
    const batch = follows.slice(i, i + BATCH_SIZE);
    const results = await Promise.all(
      batch.map(async (follow) => {
        const item = itemsById.get(follow.item_id);
        if (!item || item.is_archived) return { checked: false as const };
        try {
          return await checkFollowedItem(admin, item, follow);
        } catch (err) {
          errors.push(`${follow.item_id}: ${err instanceof Error ? err.message : String(err)}`);
          return { checked: false as const };
        }
      })
    );
    for (const r of results) {
      if (r.checked) {
        checked++;
        notificationsCreated += "notificationsCreated" in r ? r.notificationsCreated : 0;
      } else {
        skipped++;
      }
    }
    if (i + BATCH_SIZE < follows.length) await sleep(BATCH_PAUSE_MS);
  }

  return NextResponse.json({ checked, skipped, notificationsCreated, errors: errors.slice(0, 20) });
}

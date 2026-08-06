import type { SupabaseClient } from "@supabase/supabase-js";
import { extractProductSignal } from "@/lib/tracking/extract-product-signal";
import type { Database, Item, Follow } from "@/types/database";

export interface CheckResult {
  itemId: string;
  checked: boolean;
  /** Why nothing was checked, when checked is false. */
  skipReason?: string;
  notificationsCreated: number;
}

/**
 * Re-fetches one followed item's source page, compares the freshly parsed
 * price/availability against what was last known, and — only on a real,
 * detected delta — updates the item row and writes a notification. Silent
 * (no notification) when nothing actually changed, which is the common
 * case on most polls.
 */
export async function checkFollowedItem(
  admin: SupabaseClient<Database>,
  item: Item,
  follow: Follow
): Promise<CheckResult> {
  if (!item.source_url) {
    return { itemId: item.id, checked: false, skipReason: "No source URL to check.", notificationsCreated: 0 };
  }

  let html: string;
  try {
    const res = await fetch(item.source_url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; SeenBot/1.0; +https://seen.app/bot)" },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) {
      return { itemId: item.id, checked: false, skipReason: `Fetch failed (${res.status})`, notificationsCreated: 0 };
    }
    html = await res.text();
  } catch (err) {
    return {
      itemId: item.id,
      checked: false,
      skipReason: err instanceof Error ? err.message : "Fetch errored",
      notificationsCreated: 0,
    };
  }

  const signal = extractProductSignal(html);
  const notifications: Database["public"]["Tables"]["notifications"]["Insert"][] = [];
  const itemUpdate: Database["public"]["Tables"]["items"]["Update"] = {};
  const followUpdate: Database["public"]["Tables"]["follows"]["Update"] = {
    last_checked_at: new Date().toISOString(),
  };

  // Price delta — only ever compared against the last snapshot we actually
  // recorded, so the very first check after following just establishes a
  // baseline rather than "discovering" a fake drop from null.
  if (follow.track_price && signal.price != null) {
    const last = follow.last_known_price;
    if (last != null && signal.price !== last) {
      itemUpdate.price = signal.price;
      followUpdate.last_known_price = signal.price;
      if (signal.price < last) {
        notifications.push({
          user_id: follow.user_id,
          item_id: item.id,
          follow_id: follow.id,
          type: "price_drop",
          title: item.title ? `${item.title} dropped in price` : "Price drop",
          body: `Now ${formatMoney(signal.price, signal.currency)}, down from ${formatMoney(last, signal.currency)}.`,
        });
      } else {
        notifications.push({
          user_id: follow.user_id,
          item_id: item.id,
          follow_id: follow.id,
          type: "price_increase",
          title: item.title ? `${item.title} went up in price` : "Price increase",
          body: `Now ${formatMoney(signal.price, signal.currency)}, up from ${formatMoney(last, signal.currency)}.`,
        });
      }
    } else if (last == null) {
      followUpdate.last_known_price = signal.price;
    }
  }

  // Stock delta — same baseline-first rule as price.
  if (follow.track_stock && signal.inStock != null) {
    const sizeLabels = signal.sizeAvailability.filter((s) => s.inStock).map((s) => s.label);
    const soldOutLabels = signal.sizeAvailability.filter((s) => !s.inStock).map((s) => s.label);
    const lastSizes = follow.last_known_available_sizes ?? [];
    const hasBaseline = lastSizes.length > 0 || follow.last_checked_at != null;

    if (signal.sizeAvailability.length > 0) {
      itemUpdate.available_sizes = sizeLabels;
      itemUpdate.sold_out_sizes = soldOutLabels;
      if (hasBaseline) {
        const newlyBackInStock = sizeLabels.filter((s) => !lastSizes.includes(s));
        if (newlyBackInStock.length > 0) {
          notifications.push({
            user_id: follow.user_id,
            item_id: item.id,
            follow_id: follow.id,
            type: "back_in_stock",
            title: item.title ? `${item.title} is back in stock` : "Back in stock",
            body: `Size${newlyBackInStock.length > 1 ? "s" : ""} ${newlyBackInStock.join(", ")} available again.`,
          });
        }
      }
      followUpdate.last_known_available_sizes = sizeLabels;
    } else {
      // No per-size data on this page — fall back to a single overall
      // in/out signal, tracked via an internal sentinel confined to
      // follows.last_known_available_sizes for our own delta bookkeeping.
      // Never written into items.available_sizes/sold_out_sizes, which are
      // real, user-visible size labels (from AI/extension detection) —
      // overwriting them with a fake "in stock" placeholder would corrupt
      // what the item page actually displays.
      const IN_STOCK_SENTINEL = "__overall_in_stock__";
      const wasInStock = hasBaseline ? lastSizes.includes(IN_STOCK_SENTINEL) : null;
      if (wasInStock != null && signal.inStock !== wasInStock) {
        notifications.push({
          user_id: follow.user_id,
          item_id: item.id,
          follow_id: follow.id,
          type: signal.inStock ? "back_in_stock" : "sold_out",
          title: signal.inStock
            ? item.title
              ? `${item.title} is back in stock`
              : "Back in stock"
            : item.title
              ? `${item.title} sold out`
              : "Sold out",
          body: null,
        });
      }
      followUpdate.last_known_available_sizes = signal.inStock ? [IN_STOCK_SENTINEL] : [];
    }
  }

  if (Object.keys(itemUpdate).length > 0) {
    await admin.from("items").update(itemUpdate).eq("id", item.id);
  }
  await admin.from("follows").update(followUpdate).eq("id", follow.id);
  if (notifications.length > 0) {
    await admin.from("notifications").insert(notifications);
  }

  return { itemId: item.id, checked: true, notificationsCreated: notifications.length };
}

function formatMoney(value: number, currency: string | null) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD" }).format(value);
}

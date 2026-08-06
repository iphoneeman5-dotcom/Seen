import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Item } from "@/types/database";
import { hammingDistance, PHASH_DUPLICATE_THRESHOLD } from "@/lib/images/phash";

export type DuplicateMatchReason = "source_url" | "sku" | "retailer_id" | "image_phash";

export interface DuplicateMatch {
  item: Item;
  reason: DuplicateMatchReason;
  /** Set only when reason is "image_phash" — how close the visual match was. */
  hammingDistance?: number;
}

export interface DuplicateCandidate {
  sourceUrl?: string | null;
  sku?: string | null;
  retailerId?: string | null;
  retailerName?: string | null;
  imagePhash?: string | null;
}

// Only compare against items saved recently enough that "the same product,
// saved again" is plausible — bounds the phash scan instead of comparing
// against a user's entire lifetime closet on every save.
const PHASH_SCAN_LIMIT = 500;

/**
 * Looks for an existing item belonging to `userId` that is almost certainly
 * the same product as `candidate`, checked in order of confidence:
 *   1. exact `source_url` match — the same page, saved again
 *   2. `sku` + `retailer_name` match — the retailer's own catalog ID
 *   3. `retailer_id` match — a retailer-specific product ID (e.g. an ASIN)
 *   4. `image_phash` Hamming distance <= PHASH_DUPLICATE_THRESHOLD — the same
 *      photo, reposted or rehosted with no shared identifiers at all
 *
 * Archived items are excluded (an archived item re-saved is treated as
 * intentional, not a duplicate). Returns the first (highest-confidence)
 * match, or null if nothing matches.
 */
export async function findDuplicateItem(
  supabase: SupabaseClient<Database>,
  userId: string,
  candidate: DuplicateCandidate
): Promise<DuplicateMatch | null> {
  if (candidate.sourceUrl) {
    const { data } = await supabase
      .from("items")
      .select("*")
      .eq("user_id", userId)
      .eq("source_url", candidate.sourceUrl)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) return { item: data as Item, reason: "source_url" };
  }

  if (candidate.sku && candidate.retailerName) {
    const { data } = await supabase
      .from("items")
      .select("*")
      .eq("user_id", userId)
      .eq("sku", candidate.sku)
      .eq("retailer_name", candidate.retailerName)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) return { item: data as Item, reason: "sku" };
  }

  if (candidate.retailerId) {
    const { data } = await supabase
      .from("items")
      .select("*")
      .eq("user_id", userId)
      .eq("retailer_id", candidate.retailerId)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (data) return { item: data as Item, reason: "retailer_id" };
  }

  if (candidate.imagePhash) {
    const { data } = await supabase
      .from("items")
      .select("*")
      .eq("user_id", userId)
      .eq("is_archived", false)
      .not("image_phash", "is", null)
      .order("created_at", { ascending: false })
      .limit(PHASH_SCAN_LIMIT);

    let best: { item: Item; distance: number } | null = null;
    for (const row of (data ?? []) as Item[]) {
      if (!row.image_phash) continue;
      const distance = hammingDistance(candidate.imagePhash, row.image_phash);
      if (distance <= PHASH_DUPLICATE_THRESHOLD && (!best || distance < best.distance)) {
        best = { item: row, distance };
      }
    }
    if (best) return { item: best.item, reason: "image_phash", hammingDistance: best.distance };
  }

  return null;
}

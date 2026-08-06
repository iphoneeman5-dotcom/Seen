import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { parseSearchQuery, type ParsedSearchQuery } from "@/lib/ai/parse-search-query";
import type { Item } from "@/types/database";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const q = searchParams.get("q")?.trim() ?? "";
  const brand = searchParams.get("brand");
  const color = searchParams.get("color");
  const category = searchParams.get("category");
  const mode = searchParams.get("mode") ?? "keyword"; // "keyword" | "semantic"

  let items: Item[] = [];
  let understood: ParsedSearchQuery | null = null;

  if (q) {
    if (mode === "semantic") {
      // Natural-language understanding: pull hard filters (category, price
      // range, favorites) out of the query and embed only the descriptive
      // remainder, rather than diluting the vector search with "under $100".
      understood = await parseSearchQuery(q);

      const embedding = await generateEmbedding(understood?.semanticQuery || q);
      if (embedding) {
        const { data, error } = await supabase.rpc("search_items_semantic", {
          p_embedding: embedding,
          p_match_threshold: 0.65,
          p_limit: 100,
        });
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        items = (data ?? []).map((row: { item: Item }) => row.item);
      }
    }

    // Fall back to (or combine with) keyword search when semantic is
    // unavailable (no AI key configured) or returned nothing.
    if (!items.length) {
      const { data, error } = await supabase.rpc("search_items_keyword", {
        p_query: q,
        p_limit: 100,
      });
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      items = data ?? [];
    }
  } else {
    let query = supabase
      .from("items")
      .select("*")
      .eq("user_id", user.id)
      .eq("is_archived", false)
      .order("created_at", { ascending: false })
      .limit(60);

    if (brand) query = query.eq("brand", brand);
    if (color) query = query.eq("color", color);
    if (category) query = query.eq("category", category);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    items = data ?? [];
  }

  // Client-side facet narrowing when combined with a text query. Explicit
  // chip selections always win; AI-extracted filters only fill in facets
  // the user hasn't already picked one for.
  const effectiveCategory = category || understood?.category || null;
  if (q && (brand || color || effectiveCategory || understood?.priceMin != null || understood?.priceMax != null || understood?.favoritesOnly)) {
    items = items.filter((i) => {
      if (brand && i.brand !== brand) return false;
      if (color && i.color !== color) return false;
      if (effectiveCategory && i.category !== effectiveCategory) return false;
      if (understood?.priceMin != null && (i.price == null || i.price < understood.priceMin)) return false;
      if (understood?.priceMax != null && (i.price == null || i.price > understood.priceMax)) return false;
      if (understood?.favoritesOnly && !i.is_favorite) return false;
      return true;
    });
  }

  return NextResponse.json({ items, understood });
}

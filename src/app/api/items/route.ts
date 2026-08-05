import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const PAGE_SIZE = 30;

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = request.nextUrl;
  const page = Number(searchParams.get("page") ?? "0");
  const collectionId = searchParams.get("collectionId");
  const favoritesOnly = searchParams.get("favorites") === "1";
  const archived = searchParams.get("archived") === "1";

  let query = supabase
    .from("items")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_archived", archived)
    .order("created_at", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);

  if (collectionId) query = query.eq("collection_id", collectionId);
  if (favoritesOnly) query = query.eq("is_favorite", true);

  const { data, error } = await query;

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    items: data ?? [],
    hasMore: (data?.length ?? 0) === PAGE_SIZE,
    nextPage: page + 1,
  });
}

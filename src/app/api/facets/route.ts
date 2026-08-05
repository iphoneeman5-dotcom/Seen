import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { data, error } = await supabase.rpc("get_item_facets");
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const facets: Record<string, { value: string; count: number }[]> = { brand: [], category: [], color: [] };
  for (const row of data ?? []) {
    if (facets[row.facet]) facets[row.facet].push({ value: row.value, count: row.count });
  }

  return NextResponse.json({ facets });
}

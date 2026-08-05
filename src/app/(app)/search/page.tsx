import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SearchView } from "@/components/search/search-view";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: collections } = await supabase
    .from("collections")
    .select("*")
    .eq("user_id", user!.id)
    .order("position");

  return <SearchView collections={collections ?? []} />;
}

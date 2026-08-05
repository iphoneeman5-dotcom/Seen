"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Search as SearchIcon, Sparkles, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ResultsGrid } from "@/components/search/results-grid";
import { cn } from "@/lib/utils";
import type { Item, Collection } from "@/types/database";

type Facets = Record<"brand" | "category" | "color", { value: string; count: number }[]>;

const fetcher = (url: string) => fetch(url).then((r) => r.json());

function useDebounced<T>(value: T, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return debounced;
}

export function SearchView({ collections }: { collections: Collection[] }) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"keyword" | "semantic">("keyword");
  const [brand, setBrand] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [category, setCategory] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(false);

  const debouncedQuery = useDebounced(query, 350);
  const { data: facetsData } = useSWR<{ facets: Facets }>("/api/facets", fetcher);

  useEffect(() => {
    const params = new URLSearchParams();
    if (debouncedQuery) params.set("q", debouncedQuery);
    if (mode === "semantic") params.set("mode", "semantic");
    if (brand) params.set("brand", brand);
    if (color) params.set("color", color);
    if (category) params.set("category", category);

    setLoading(true);
    fetch(`/api/search?${params.toString()}`)
      .then((r) => r.json())
      .then((data) => setItems(data.items ?? []))
      .finally(() => setLoading(false));
  }, [debouncedQuery, mode, brand, color, category]);

  const facets = facetsData?.facets;
  const hasActiveFilters = brand || color || category;

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-3xl italic">Search</h1>
        <p className="text-sm text-muted-foreground">Find anything in your closet.</p>
      </div>

      <div className="mb-4 flex gap-2">
        <div className="relative flex-1">
          <SearchIcon className="absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, brand, color, category…"
            className="pl-11"
          />
        </div>
        <Button
          type="button"
          variant={mode === "semantic" ? "brand" : "outline"}
          onClick={() => setMode(mode === "semantic" ? "keyword" : "semantic")}
        >
          <Sparkles className="size-4" />
          Semantic
        </Button>
      </div>

      {facets && (
        <div className="mb-6 flex flex-wrap gap-2">
          {facets.category?.slice(0, 8).map((f) => (
            <FilterChip
              key={f.value}
              active={category === f.value}
              onClick={() => setCategory(category === f.value ? null : f.value)}
            >
              {f.value} ({f.count})
            </FilterChip>
          ))}
          {facets.color?.slice(0, 8).map((f) => (
            <FilterChip
              key={f.value}
              active={color === f.value}
              onClick={() => setColor(color === f.value ? null : f.value)}
            >
              {f.value}
            </FilterChip>
          ))}
          {facets.brand?.slice(0, 8).map((f) => (
            <FilterChip
              key={f.value}
              active={brand === f.value}
              onClick={() => setBrand(brand === f.value ? null : f.value)}
            >
              {f.value}
            </FilterChip>
          ))}
          {hasActiveFilters && (
            <button
              onClick={() => {
                setBrand(null);
                setColor(null);
                setCategory(null);
              }}
              className="flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-muted-foreground hover:text-foreground"
            >
              <X className="size-3" /> Clear filters
            </button>
          )}
        </div>
      )}

      {loading ? (
        <div className="columns-2 gap-4 sm:columns-3 lg:columns-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="mb-4 aspect-[3/4] w-full break-inside-avoid" />
          ))}
        </div>
      ) : (
        <ResultsGrid items={items} collections={collections} />
      )}
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Badge
      variant={active ? "default" : "outline"}
      className={cn("cursor-pointer capitalize select-none", !active && "hover:bg-accent")}
      onClick={onClick}
    >
      {children}
    </Badge>
  );
}

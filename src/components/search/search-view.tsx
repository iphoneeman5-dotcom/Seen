"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search as SearchIcon, Sparkles, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { ResultsGrid } from "@/components/search/results-grid";
import { cn, capitalize, formatPrice } from "@/lib/utils";
import { queryKeys } from "@/lib/query/keys";
import type { Item, Collection } from "@/types/database";
import type { ParsedSearchQuery } from "@/lib/ai/parse-search-query";

type Facets = Record<"brand" | "category" | "color", { value: string; count: number }[]>;

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request to ${url} failed with ${res.status}`);
  return res.json();
}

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

  const debouncedQuery = useDebounced(query, 350);

  const { data: facetsData } = useQuery({
    queryKey: queryKeys.facets.all,
    queryFn: () => fetchJson<{ facets: Facets }>("/api/facets"),
    staleTime: 5 * 60 * 1000, // facets change rarely; cache longer than default
  });

  const searchParamsKey = { q: debouncedQuery, mode, brand, color, category };

  const { data: searchData, isFetching: loading } = useQuery({
    // TanStack Query keys on this exact params object — a response for
    // stale params can never clobber a newer one, replacing the manual
    // fetch+useState pattern that had no request-ordering guard.
    queryKey: queryKeys.search.results(searchParamsKey),
    queryFn: () => {
      const params = new URLSearchParams();
      if (debouncedQuery) params.set("q", debouncedQuery);
      if (mode === "semantic") params.set("mode", "semantic");
      if (brand) params.set("brand", brand);
      if (color) params.set("color", color);
      if (category) params.set("category", category);
      return fetchJson<{ items: Item[]; understood: ParsedSearchQuery | null }>(`/api/search?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData, // keep old results visible while refetching
  });

  const facets = facetsData?.facets;
  const items = searchData?.items ?? [];
  const hasActiveFilters = brand || color || category;
  const understood = mode === "semantic" ? searchData?.understood : null;
  const understoodChips = understood
    ? [
        understood.category && capitalize(understood.category),
        understood.favoritesOnly && "Favorites",
        understood.priceMin != null && understood.priceMax != null
          ? `${formatPrice(understood.priceMin)}–${formatPrice(understood.priceMax)}`
          : understood.priceMax != null
            ? `Under ${formatPrice(understood.priceMax)}`
            : understood.priceMin != null
              ? `Over ${formatPrice(understood.priceMin)}`
              : null,
      ].filter((v): v is string => !!v)
    : [];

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
            placeholder={
              mode === "semantic"
                ? "Try “red dresses under $150” or “that beige coat”…"
                : "Search by name, brand, color, category…"
            }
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

      {understoodChips.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1 text-xs text-muted-foreground">
            <Sparkles className="size-3 text-brand" />
            Seen understood:
          </span>
          {understoodChips.map((chip) => (
            <Badge key={chip} variant="secondary" className="capitalize">
              {chip}
            </Badge>
          ))}
        </div>
      )}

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

      {loading && !items.length ? (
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

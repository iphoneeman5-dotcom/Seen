/**
 * Central query-key factory for TanStack Query.
 *
 * Convention: every leaf is a function returning a readonly tuple, and
 * broader keys are prefixes of narrower ones, so `queryClient.invalidateQueries`
 * can target a whole namespace (e.g. `queryKeys.items.all`) or one exact
 * query (e.g. `queryKeys.items.detail(id)`). Keep every new feature's keys
 * here instead of inlining string arrays at call sites, so the key shape
 * only lives in one place.
 */
export const queryKeys = {
  facets: {
    all: ["facets"] as const,
  },
  search: {
    all: ["search"] as const,
    results: (params: { q: string; mode: string; brand: string | null; color: string | null; category: string | null }) =>
      [...queryKeys.search.all, params] as const,
  },
  items: {
    all: ["items"] as const,
    list: (filters?: Record<string, unknown>) => [...queryKeys.items.all, "list", filters ?? {}] as const,
    detail: (id: string) => [...queryKeys.items.all, "detail", id] as const,
  },
  collections: {
    all: ["collections"] as const,
    detail: (id: string) => [...queryKeys.collections.all, "detail", id] as const,
  },
  outfits: {
    all: ["outfits"] as const,
    detail: (id: string) => [...queryKeys.outfits.all, "detail", id] as const,
  },
  sizeProfile: {
    all: ["size-profile"] as const,
  },
  autoSaveSettings: {
    all: ["auto-save-settings"] as const,
  },
  notifications: {
    all: ["notifications"] as const,
  },
} as const;

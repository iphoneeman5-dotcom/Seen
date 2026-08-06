"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider as TanstackQueryClientProvider } from "@tanstack/react-query";

/**
 * One QueryClient per browser session, created lazily inside `useState` so
 * it survives re-renders but never leaks across requests on the server
 * (Next.js App Router re-imports modules per request server-side — a
 * module-level singleton would leak data between users).
 */
function makeQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data like facets/search results is cheap to refetch and can go
        // stale quickly (prices/stock change), but we don't want every
        // window focus to spam the API — 30s is a reasonable middle ground.
        staleTime: 30 * 1000,
        retry: 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}

let browserQueryClient: QueryClient | undefined;

function getQueryClient() {
  if (typeof window === "undefined") {
    // Server: always make a new client.
    return makeQueryClient();
  }
  // Browser: reuse the client across the whole session.
  if (!browserQueryClient) browserQueryClient = makeQueryClient();
  return browserQueryClient;
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const queryClient = getQueryClient();
  return <TanstackQueryClientProvider client={queryClient}>{children}</TanstackQueryClientProvider>;
}

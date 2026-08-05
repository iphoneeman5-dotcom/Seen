// Hand-written types mirroring supabase/migrations/*.sql.
// Once the project is linked, regenerate with:
//   npx supabase gen types typescript --project-id <ref> > src/types/database.ts
// and this file becomes the source of truth for the Supabase client generics.

export type ItemSource =
  | "tiktok"
  | "instagram"
  | "pinterest"
  | "safari"
  | "chrome"
  | "image"
  | "camera"
  | "upload";

export type Gender = "men" | "women" | "unisex" | "kids" | "unknown";

export type SizeCategory = "tops" | "bottoms" | "dresses" | "shoes" | "outerwear" | "activewear" | "general";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  username: string | null;
  onboarded: boolean;
  theme: "light" | "dark" | "system";
  default_sizes: Partial<Record<SizeCategory, string>>;
  created_at: string;
  updated_at: string;
}

export interface Collection {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  cover_item_id: string | null;
  is_favorite: boolean;
  is_private: boolean;
  position: number;
  created_at: string;
  updated_at: string;
}

export interface Item {
  id: string;
  user_id: string;
  collection_id: string | null;
  source: ItemSource;
  source_url: string | null;
  store_name: string | null;
  image_url: string;
  image_path: string | null;
  blur_data_url: string | null;
  width: number | null;
  height: number | null;
  title: string | null;
  price: number | null;
  currency: string | null;
  brand: string | null;
  category: string | null;
  subcategory: string | null;
  size: string | null;
  color: string | null;
  color_hex: string | null;
  material: string | null;
  pattern: string | null;
  gender: Gender | null;
  price_estimate_low: number | null;
  price_estimate_high: number | null;
  ai_confidence: number | null;
  ai_processed_at: string | null;
  ai_raw_response: Record<string, unknown> | null;
  tags: string[];
  search_keywords: string | null;
  embedding?: number[] | null;
  is_favorite: boolean;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface SavedLink {
  id: string;
  user_id: string;
  item_id: string | null;
  url: string;
  title: string | null;
  image_url: string | null;
  price: number | null;
  store_name: string | null;
  source: ItemSource;
  status: "pending" | "processing" | "processed" | "failed";
  error: string | null;
  created_at: string;
  processed_at: string | null;
}

export interface AiMetadata {
  id: string;
  item_id: string;
  user_id: string;
  model: string;
  brand: string | null;
  category: string | null;
  subcategory: string | null;
  color: string | null;
  color_hex: string | null;
  material: string | null;
  pattern: string | null;
  gender: string | null;
  price_estimate_low: number | null;
  price_estimate_high: number | null;
  confidence: number | null;
  tags: string[];
  raw_response: Record<string, unknown>;
  created_at: string;
}

export interface ExtensionToken {
  id: string;
  user_id: string;
  token_hash: string;
  name: string;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
  expires_at: string;
}

export interface ItemEvent {
  id: string;
  item_id: string;
  user_id: string;
  event_type:
    | "created"
    | "viewed"
    | "favorited"
    | "unfavorited"
    | "moved"
    | "archived"
    | "restored";
  metadata: Record<string, unknown>;
  created_at: string;
}

// IMPORTANT: every Row/Insert/Update/Args/Returns entry below is wrapped in
// `Simplify<>`. supabase-js's generic default-parameter resolution silently
// collapses to `never` for every table when these reference named
// interfaces (or `Partial<NamedInterface>`) directly instead of a fully
// expanded object type — this mapped-type wrapper forces that expansion.
// Verified against @supabase/supabase-js 2.112 + @supabase/ssr 0.12; don't
// remove it even though it looks redundant.
type Simplify<T> = { [K in keyof T]: T[K] } & {};

type NoRelationships = { Relationships: [] };

// The app deliberately avoids PostgREST's nested embed syntax
// (`select("*, items:items(...)")`) in favor of separate queries joined
// client-side — it's simpler to type correctly and easier to paginate.
// So every table can safely declare no relationships here.

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: Simplify<Profile>;
        Insert: Simplify<Partial<Profile> & { id: string; email: string }>;
        Update: Simplify<Partial<Profile>>;
      } & NoRelationships;
      collections: {
        Row: Simplify<Collection>;
        Insert: Simplify<Partial<Collection> & { user_id: string; name: string }>;
        Update: Simplify<Partial<Collection>>;
      } & NoRelationships;
      items: {
        Row: Simplify<Item>;
        Insert: Simplify<Partial<Item> & { user_id: string; image_url: string }>;
        Update: Simplify<Partial<Item>>;
      } & NoRelationships;
      saved_links: {
        Row: Simplify<SavedLink>;
        Insert: Simplify<Partial<SavedLink> & { user_id: string; url: string }>;
        Update: Simplify<Partial<SavedLink>>;
      } & NoRelationships;
      ai_metadata: {
        Row: Simplify<AiMetadata>;
        Insert: Simplify<Partial<AiMetadata> & { item_id: string; user_id: string; model: string; raw_response: Record<string, unknown> }>;
        Update: Simplify<Partial<AiMetadata>>;
      } & NoRelationships;
      extension_tokens: {
        Row: Simplify<ExtensionToken>;
        Insert: Simplify<Partial<ExtensionToken> & { user_id: string; token_hash: string }>;
        Update: Simplify<Partial<ExtensionToken>>;
      } & NoRelationships;
      item_events: {
        Row: Simplify<ItemEvent>;
        Insert: Simplify<Partial<ItemEvent> & { item_id: string; user_id: string; event_type: ItemEvent["event_type"] }>;
        Update: Simplify<Partial<ItemEvent>>;
      } & NoRelationships;
    };
    Views: Record<string, never>;
    Functions: {
      search_items_keyword: {
        Args: Simplify<{ p_query: string; p_limit?: number; p_offset?: number }>;
        Returns: Simplify<Item>[];
      };
      search_items_semantic: {
        Args: Simplify<{ p_embedding: number[]; p_match_threshold?: number; p_limit?: number }>;
        Returns: Simplify<{ item: Simplify<Item>; similarity: number }>[];
      };
      search_items_similar: {
        Args: Simplify<{ p_item_id: string; p_limit?: number }>;
        Returns: Simplify<Item & { similarity: number }>[];
      };
      get_item_facets: {
        Args: Record<string, never>;
        Returns: Simplify<{ facet: string; value: string; count: number }>[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

-- ============================================================================
-- Seen — Product detection
-- Extends items with the full retailer-fact vocabulary Seen Vision extracts,
-- and records *which* extraction tier actually produced each field so the
-- UI can honestly show "retailer-confirmed" vs. "AI-estimated" instead of
-- one blanket confidence score covering everything.
-- ============================================================================

do $$ begin
  create type public.detection_source as enum (
    'structured_data',  -- schema.org / JSON-LD Product data the retailer publishes
    'retailer_api',      -- a retailer's own product API, where integrated
    'html',               -- DOM heuristics (price selectors, largest image, etc.)
    'metadata',            -- Open Graph / meta tags
    'ai_vision'              -- OpenAI vision fallback when nothing structured exists
  );
exception
  when duplicate_object then null;
end $$;

alter table public.items
  add column if not exists original_price numeric(10, 2),
  add column if not exists discount_percent numeric(5, 2),
  add column if not exists sku text,
  add column if not exists retailer_id text,
  add column if not exists retailer_name text,
  add column if not exists description text,
  add column if not exists available_sizes text[] not null default '{}',
  add column if not exists sold_out_sizes text[] not null default '{}',
  add column if not exists detection_source public.detection_source,
  add column if not exists detection_confidence numeric(4, 3) check (detection_confidence between 0 and 1);

comment on column public.items.original_price is
  'Pre-discount list price, when the retailer shows one. Never fabricated — null when not present on the source page.';
comment on column public.items.discount_percent is
  'Retailer-stated or computed ((original_price - price) / original_price). Null unless original_price is known.';
comment on column public.items.retailer_id is
  'The retailer''s own product/variant identifier, when exposed (distinct from our internal item id) — used for duplicate detection.';
comment on column public.items.retailer_name is
  'Canonical retailer name (e.g. "Zara"), distinct from the free-text store_name captured from the page''s hostname.';
comment on column public.items.detection_source is
  'Which extraction tier actually produced this item''s core fields — see src/lib/detection/pipeline.ts. Drives the "retailer-confirmed vs. AI-estimated" UI distinction.';

-- A generated column would be cleaner but discount math needs both values
-- present and non-zero; compute it in application code at write time
-- instead (src/lib/detection/pipeline.ts) and just store the result here.

create index if not exists idx_items_sku on public.items (sku) where sku is not null;
create index if not exists idx_items_retailer_id on public.items (retailer_id) where retailer_id is not null;

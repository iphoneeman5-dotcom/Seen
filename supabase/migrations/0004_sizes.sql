-- ============================================================================
-- Seen — Sizes
-- Lets the extension capture the size a shopper picked on a product page,
-- and falls back to the user's own saved default size (per category) when
-- the page didn't have one selected.
-- ============================================================================

alter table public.items
  add column if not exists size text;

comment on column public.items.size is
  'Size captured from the source page at save time, or backfilled from the
   user''s default_sizes once the item''s category is known.';

alter table public.profiles
  add column if not exists default_sizes jsonb not null default '{}'::jsonb;

comment on column public.profiles.default_sizes is
  'User-configured default sizes, keyed by item category
   (tops/bottoms/dresses/shoes/outerwear/activewear) plus an optional
   "general" fallback key. Used to backfill items.size when a product page
   does not expose a selected size.';

-- ============================================================================
-- Seen — Duplicate detection
-- Adds the one column not already covered by 0005_product_detection.sql's
-- sku/retailer_id fields: a perceptual image hash, for catching the same
-- product re-saved from a different URL/retailer with no shared SKU (a
-- reposted TikTok, a screenshot vs. the original page, etc). Matching is
-- done in application code (src/lib/items/duplicate-detection.ts) via
-- Hamming distance over this hash — Postgres has no bit-distance operator
-- we'd want to index on for a 64-bit hash at this scale, so this stays a
-- plain indexed column scanned in-app rather than a DB-side function.
-- ============================================================================

alter table public.items add column if not exists image_phash text;

comment on column public.items.image_phash is
  '16-char hex dHash (64-bit) of the saved image, from src/lib/images/phash.ts. Used for duplicate detection via Hamming distance — never shown to the user.';

create index if not exists idx_items_source_url on public.items (user_id, source_url) where source_url is not null;
create index if not exists idx_items_image_phash on public.items (user_id, image_phash) where image_phash is not null;

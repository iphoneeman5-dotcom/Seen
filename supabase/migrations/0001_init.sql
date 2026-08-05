-- ============================================================================
-- Seen — Initial schema
-- One closet. Every device.
-- ============================================================================

-- Extensions -----------------------------------------------------------------
create extension if not exists "pgcrypto";      -- gen_random_uuid()
create extension if not exists "pg_trgm";        -- fuzzy keyword search
create extension if not exists "vector";         -- embeddings for semantic search

-- ============================================================================
-- profiles — one row per auth.users, public-facing profile data
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  username text unique,
  onboarded boolean not null default false,
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is 'Public profile data for each authenticated user.';

-- ============================================================================
-- collections — user-defined folders/boards of items
-- ============================================================================
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  description text,
  cover_item_id uuid, -- fk added after items table exists
  is_favorite boolean not null default false,
  is_private boolean not null default true,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

-- ============================================================================
-- items — the core wardrobe-inspiration object
-- ============================================================================
create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  collection_id uuid references public.collections (id) on delete set null,

  -- source
  source text not null default 'upload' check (
    source in ('tiktok', 'instagram', 'pinterest', 'safari', 'chrome', 'image', 'camera', 'upload')
  ),
  source_url text,
  store_name text,

  -- media
  image_url text not null,
  image_path text,            -- storage object path
  blur_data_url text,         -- base64 LQIP placeholder
  width integer,
  height integer,

  -- user-entered / scraped basics
  title text,
  price numeric(10, 2),
  currency text default 'USD',

  -- AI-detected structured metadata (denormalized for fast reads/filtering)
  brand text,
  category text,               -- e.g. 'outerwear', 'tops', 'bottoms', 'shoes', 'accessories'
  subcategory text,
  color text,
  color_hex text,
  material text,
  pattern text,
  gender text check (gender in ('men', 'women', 'unisex', 'kids', 'unknown')),
  price_estimate_low numeric(10, 2),
  price_estimate_high numeric(10, 2),
  ai_confidence numeric(4, 3) check (ai_confidence between 0 and 1),
  ai_processed_at timestamptz,
  ai_raw_response jsonb,

  -- search
  tags text[] not null default '{}',
  search_keywords text,        -- generated tsvector source text
  embedding vector(1536),      -- OpenAI text-embedding-3-small dimension

  is_favorite boolean not null default false,
  is_archived boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.collections
  add constraint collections_cover_item_fk
  foreign key (cover_item_id) references public.items (id) on delete set null;

-- generated tsvector column for keyword search
alter table public.items
  add column if not exists search_vector tsvector
  generated always as (
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(brand, '')), 'A') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(category, '')), 'B') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(subcategory, '')), 'B') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(color, '')), 'C') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(material, '')), 'C') ||
    setweight(to_tsvector('pg_catalog.english'::regconfig, coalesce(store_name, '')), 'C')
  ) stored;
-- Note: tags are intentionally excluded from search_vector because
-- array_to_string() is STABLE (not IMMUTABLE) in Postgres, which is
-- disallowed in a generated column expression. Tags remain searchable
-- via the separate GIN index on the tags column itself (idx_items_tags).

-- ============================================================================
-- saved_links — raw links captured before/without full AI processing
-- (e.g. queued extension captures, "save for later")
-- ============================================================================
create table if not exists public.saved_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid references public.items (id) on delete set null,
  url text not null,
  title text,
  image_url text,
  price numeric(10, 2),
  store_name text,
  source text not null default 'chrome' check (
    source in ('tiktok', 'instagram', 'pinterest', 'safari', 'chrome', 'image', 'camera', 'upload')
  ),
  status text not null default 'pending' check (status in ('pending', 'processing', 'processed', 'failed')),
  error text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);

-- ============================================================================
-- ai_metadata — full audit trail of every AI analysis run on an item
-- (items table holds the *current* denormalized values; this holds history)
-- ============================================================================
create table if not exists public.ai_metadata (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  model text not null,
  brand text,
  category text,
  subcategory text,
  color text,
  color_hex text,
  material text,
  pattern text,
  gender text,
  price_estimate_low numeric(10, 2),
  price_estimate_high numeric(10, 2),
  confidence numeric(4, 3),
  tags text[] default '{}',
  raw_response jsonb not null,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- extension_tokens — long-lived tokens the Chrome extension uses to
-- authenticate saves back to a user's account without a full session
-- ============================================================================
create table if not exists public.extension_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  token_hash text not null unique,
  name text not null default 'Chrome Extension',
  last_used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '1 year')
);

-- ============================================================================
-- item_events — lightweight activity log (favorited, moved, viewed) for
-- "recent" feeds and future analytics
-- ============================================================================
create table if not exists public.item_events (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  event_type text not null check (event_type in ('created', 'viewed', 'favorited', 'unfavorited', 'moved', 'archived', 'restored')),
  metadata jsonb default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- Indexes
-- ============================================================================
create index if not exists idx_items_user_id on public.items (user_id);
create index if not exists idx_items_collection_id on public.items (collection_id);
create index if not exists idx_items_category on public.items (category);
create index if not exists idx_items_brand on public.items (brand);
create index if not exists idx_items_color on public.items (color);
create index if not exists idx_items_created_at on public.items (created_at desc);
create index if not exists idx_items_search_vector on public.items using gin (search_vector);
create index if not exists idx_items_tags on public.items using gin (tags);
create index if not exists idx_items_embedding on public.items using ivfflat (embedding vector_cosine_ops) with (lists = 100);
create index if not exists idx_items_title_trgm on public.items using gin (title gin_trgm_ops);

create index if not exists idx_collections_user_id on public.collections (user_id);
create index if not exists idx_saved_links_user_id on public.saved_links (user_id);
create index if not exists idx_saved_links_status on public.saved_links (status);
create index if not exists idx_ai_metadata_item_id on public.ai_metadata (item_id);
create index if not exists idx_extension_tokens_user_id on public.extension_tokens (user_id);
create index if not exists idx_extension_tokens_token_hash on public.extension_tokens (token_hash);
create index if not exists idx_item_events_item_id on public.item_events (item_id);
create index if not exists idx_item_events_user_id on public.item_events (user_id);

-- ============================================================================
-- updated_at triggers
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_collections_updated_at on public.collections;
create trigger trg_collections_updated_at before update on public.collections
  for each row execute function public.set_updated_at();

drop trigger if exists trg_items_updated_at on public.items;
create trigger trg_items_updated_at before update on public.items
  for each row execute function public.set_updated_at();

-- ============================================================================
-- new user -> profile bootstrap
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- item_events auto-log on item creation / favorite toggle
-- ============================================================================
create or replace function public.log_item_created()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.item_events (item_id, user_id, event_type)
  values (new.id, new.user_id, 'created');
  return new;
end;
$$;

drop trigger if exists trg_items_log_created on public.items;
create trigger trg_items_log_created after insert on public.items
  for each row execute function public.log_item_created();

create or replace function public.log_item_favorited()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  if new.is_favorite is distinct from old.is_favorite then
    insert into public.item_events (item_id, user_id, event_type)
    values (new.id, new.user_id, case when new.is_favorite then 'favorited' else 'unfavorited' end);
  end if;
  return new;
end;
$$;

drop trigger if exists trg_items_log_favorited on public.items;
create trigger trg_items_log_favorited after update on public.items
  for each row execute function public.log_item_favorited();

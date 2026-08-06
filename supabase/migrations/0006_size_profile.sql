-- ============================================================================
-- Seen — Size profile
-- Replaces the flat profiles.default_sizes jsonb (kept, untouched, as a
-- legacy fallback — see comment below) with real structured sizing: regional
-- systems, body measurements, fit preference, and brand-specific overrides
-- ("Nike Shoes US10", "Levi's 32x30").
-- ============================================================================

do $$ begin
  create type public.size_region as enum ('US', 'EU', 'UK', 'letter');
exception
  when duplicate_object then null;
end $$;

do $$ begin
  create type public.fit_preference as enum ('slim', 'regular', 'relaxed', 'oversized');
exception
  when duplicate_object then null;
end $$;

-- ============================================================================
-- size_profiles — one row per user per category. Not every field applies to
-- every category (e.g. "inseam" is meaningless for hats); the app only
-- renders/asks for the fields relevant to whichever category is being set.
-- ============================================================================
create table if not exists public.size_profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (
    category in ('tops', 'shirts', 'jackets', 'pants', 'jeans', 'shorts', 'shoes', 'belts', 'rings', 'hats', 'accessories')
  ),
  region public.size_region not null default 'US',
  size_label text,                 -- e.g. "M", "10", "32", "7.5" — interpreted per category+region
  chest numeric(5, 2),
  waist numeric(5, 2),
  inseam numeric(5, 2),
  neck numeric(5, 2),
  sleeve numeric(5, 2),
  fit public.fit_preference not null default 'regular',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, category)
);

comment on table public.size_profiles is
  'Per-category size profile, set during onboarding and editable any time. All fields optional — the whole flow is skippable per the brief.';

-- ============================================================================
-- brand_sizes — brand-specific overrides layered on top of size_profiles.
-- Smart Size Matching checks here first, then falls back to size_profiles.
-- Example rows: (user, "Nike", "shoes", "US10"), (user, "Levi's", "jeans", "32x30").
-- ============================================================================
create table if not exists public.brand_sizes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  brand text not null,
  category text not null,
  region public.size_region not null default 'US',
  size_label text not null,
  note text,
  created_at timestamptz not null default now(),
  unique (user_id, brand, category)
);

comment on table public.brand_sizes is
  'User-confirmed brand-specific sizes ("Nike Shoes US10") that override the general size_profiles guess for that brand+category.';

alter table public.size_profiles enable row level security;
alter table public.brand_sizes enable row level security;

create policy "size_profiles: select own" on public.size_profiles for select using (auth.uid() = user_id);
create policy "size_profiles: insert own" on public.size_profiles for insert with check (auth.uid() = user_id);
create policy "size_profiles: update own" on public.size_profiles for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "size_profiles: delete own" on public.size_profiles for delete using (auth.uid() = user_id);

create policy "brand_sizes: select own" on public.brand_sizes for select using (auth.uid() = user_id);
create policy "brand_sizes: insert own" on public.brand_sizes for insert with check (auth.uid() = user_id);
create policy "brand_sizes: update own" on public.brand_sizes for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "brand_sizes: delete own" on public.brand_sizes for delete using (auth.uid() = user_id);

drop trigger if exists trg_size_profiles_updated_at on public.size_profiles;
create trigger trg_size_profiles_updated_at before update on public.size_profiles
  for each row execute function public.set_updated_at();

create index if not exists idx_size_profiles_user_id on public.size_profiles (user_id);
create index if not exists idx_brand_sizes_user_id on public.brand_sizes (user_id);
create index if not exists idx_brand_sizes_brand on public.brand_sizes (brand);

-- Note: profiles.default_sizes (0004_sizes.sql) is deliberately left in
-- place, not dropped. It stays the fast-path fallback used by
-- src/app/api/extension/save/route.ts until the Size Profile Onboarding
-- feature reads/writes size_profiles directly — see ARCHITECTURE.md.

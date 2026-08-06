-- ============================================================================
-- Seen — Auto Save rules
-- Auto Save is off by default (enabled=false here matches the onboarding
-- default in the brief). A structured table instead of a growing jsonb
-- blob, since Smart Auto Save's rule engine (src/lib/auto-save/rules.ts)
-- needs to query/validate these fields, not just stash them.
-- ============================================================================

create table if not exists public.auto_save_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  enabled boolean not null default false,
  category_allowlist text[] not null default '{}',   -- empty = all categories
  brand_allowlist text[] not null default '{}',         -- empty = all brands
  budget_max numeric(10, 2),                              -- null = no budget cap
  only_if_size_exists boolean not null default false,
  never_save_sold_out boolean not null default true,
  site_denylist text[] not null default '{}',
  paused_until timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.auto_save_settings is
  'One row per user. enabled=false is the hard default set during onboarding — Smart Auto Save never runs until a user explicitly opts in. See ARCHITECTURE.md and the Smart Auto Save feature for the dwell-time + confidence gate this feeds.';

alter table public.auto_save_settings enable row level security;

create policy "auto_save_settings: select own" on public.auto_save_settings for select using (auth.uid() = user_id);
create policy "auto_save_settings: insert own" on public.auto_save_settings for insert with check (auth.uid() = user_id);
create policy "auto_save_settings: update own" on public.auto_save_settings for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop trigger if exists trg_auto_save_settings_updated_at on public.auto_save_settings;
create trigger trg_auto_save_settings_updated_at before update on public.auto_save_settings
  for each row execute function public.set_updated_at();

-- Bootstrap a disabled-by-default row alongside every new profile, same
-- pattern as public.handle_new_user() in 0001_init.sql.
create or replace function public.handle_new_user_auto_save_defaults()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.auto_save_settings (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_profile_created_auto_save_defaults on public.profiles;
create trigger on_profile_created_auto_save_defaults
  after insert on public.profiles
  for each row execute function public.handle_new_user_auto_save_defaults();

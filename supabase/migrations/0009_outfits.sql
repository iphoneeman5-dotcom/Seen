-- ============================================================================
-- Seen — AI Outfit Builder
-- Generated outfits are real, persisted rows — editable, shareable,
-- deletable — not ephemeral AI output thrown away after one render.
-- ============================================================================

create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  occasion text,              -- e.g. "date night", "vacation", "old money", "minimal"
  description text,
  cover_item_id uuid references public.items (id) on delete set null,
  is_ai_generated boolean not null default true,
  generation_prompt text,     -- the request that produced it, for regeneration/debugging
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.outfit_items (
  outfit_id uuid not null references public.outfits (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  role text,                   -- e.g. "top", "bottom", "shoes", "outerwear", "accessory"
  position integer not null default 0,
  primary key (outfit_id, item_id)
);

alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;

create policy "outfits: select own" on public.outfits for select using (auth.uid() = user_id);
create policy "outfits: insert own" on public.outfits for insert with check (auth.uid() = user_id);
create policy "outfits: update own" on public.outfits for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "outfits: delete own" on public.outfits for delete using (auth.uid() = user_id);

create policy "outfit_items: select own" on public.outfit_items
  for select using (exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid()));
create policy "outfit_items: insert own" on public.outfit_items
  for insert with check (
    exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid())
    and exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid())
  );
create policy "outfit_items: delete own" on public.outfit_items
  for delete using (exists (select 1 from public.outfits o where o.id = outfit_id and o.user_id = auth.uid()));

drop trigger if exists trg_outfits_updated_at on public.outfits;
create trigger trg_outfits_updated_at before update on public.outfits
  for each row execute function public.set_updated_at();

create index if not exists idx_outfits_user_id on public.outfits (user_id, created_at desc);
create index if not exists idx_outfit_items_item_id on public.outfit_items (item_id);

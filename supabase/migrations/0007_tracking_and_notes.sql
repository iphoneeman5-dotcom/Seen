-- ============================================================================
-- Seen — Price/stock tracking, notes, and many-to-many collections
-- ============================================================================

alter table public.items
  add column if not exists notes text;

comment on column public.items.notes is 'Free-text personal notes the user attaches to a saved item.';

-- ============================================================================
-- collection_items — proper many-to-many between items and collections.
-- items.collection_id (0001_init.sql) is kept, untouched, as the
-- "primary/original" collection for backward compatibility with existing
-- reads; collection_items is the new source of truth for "an item can live
-- in more than one board at once." Existing single-collection data is
-- backfilled below so nothing already saved silently loses its collection.
-- ============================================================================
create table if not exists public.collection_items (
  collection_id uuid not null references public.collections (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, item_id)
);

insert into public.collection_items (collection_id, item_id, added_at)
select collection_id, id, created_at
from public.items
where collection_id is not null
on conflict do nothing;

alter table public.collection_items enable row level security;

create policy "collection_items: select own" on public.collection_items
  for select using (
    exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
  );
create policy "collection_items: insert own" on public.collection_items
  for insert with check (
    exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
    and exists (select 1 from public.items i where i.id = item_id and i.user_id = auth.uid())
  );
create policy "collection_items: delete own" on public.collection_items
  for delete using (
    exists (select 1 from public.collections c where c.id = collection_id and c.user_id = auth.uid())
  );

create index if not exists idx_collection_items_item_id on public.collection_items (item_id);

-- ============================================================================
-- follows — price/stock tracking subscriptions. One row per user+item.
-- Stores the last-known snapshot so a scheduled job only notifies on a real
-- delta rather than re-notifying every poll.
-- ============================================================================
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  track_price boolean not null default true,
  track_stock boolean not null default true,
  last_known_price numeric(10, 2),
  last_known_available_sizes text[] not null default '{}',
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);

comment on table public.follows is
  'Price/stock tracking subscriptions. A scheduled Edge Function polls source_url for followed items and writes notifications on delta — see src/lib/tracking/.';

alter table public.follows enable row level security;

create policy "follows: select own" on public.follows for select using (auth.uid() = user_id);
create policy "follows: insert own" on public.follows for insert with check (auth.uid() = user_id);
create policy "follows: update own" on public.follows for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "follows: delete own" on public.follows for delete using (auth.uid() = user_id);

create index if not exists idx_follows_user_id on public.follows (user_id);
create index if not exists idx_follows_item_id on public.follows (item_id);

-- ============================================================================
-- notifications — price drops, restocks, low stock, new colors. Generated
-- by the tracking job; read/dismissed by the user in-app.
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid references public.items (id) on delete cascade,
  follow_id uuid references public.follows (id) on delete cascade,
  type text not null check (type in ('price_drop', 'price_increase', 'back_in_stock', 'low_stock', 'new_color', 'sold_out')),
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.notifications enable row level security;

create policy "notifications: select own" on public.notifications for select using (auth.uid() = user_id);
create policy "notifications: update own" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notifications: delete own" on public.notifications for delete using (auth.uid() = user_id);
-- insert is server-only (service role, from the tracking job) — no client insert policy.

create index if not exists idx_notifications_user_id on public.notifications (user_id, created_at desc);
create index if not exists idx_notifications_unread on public.notifications (user_id) where read_at is null;

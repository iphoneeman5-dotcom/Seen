-- ============================================================================
-- Seen — Row Level Security
-- Every table is owned by a single user (user_id / id = auth.uid()).
-- Nothing is readable or writable across accounts.
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.items enable row level security;
alter table public.saved_links enable row level security;
alter table public.ai_metadata enable row level security;
alter table public.extension_tokens enable row level security;
alter table public.item_events enable row level security;

-- profiles --------------------------------------------------------------
create policy "profiles: select own" on public.profiles
  for select using (auth.uid() = id);

create policy "profiles: update own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create policy "profiles: insert own" on public.profiles
  for insert with check (auth.uid() = id);

-- collections -------------------------------------------------------------
create policy "collections: select own" on public.collections
  for select using (auth.uid() = user_id);

create policy "collections: insert own" on public.collections
  for insert with check (auth.uid() = user_id);

create policy "collections: update own" on public.collections
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "collections: delete own" on public.collections
  for delete using (auth.uid() = user_id);

-- items ---------------------------------------------------------------------
create policy "items: select own" on public.items
  for select using (auth.uid() = user_id);

create policy "items: insert own" on public.items
  for insert with check (auth.uid() = user_id);

create policy "items: update own" on public.items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "items: delete own" on public.items
  for delete using (auth.uid() = user_id);

-- saved_links -----------------------------------------------------------
create policy "saved_links: select own" on public.saved_links
  for select using (auth.uid() = user_id);

create policy "saved_links: insert own" on public.saved_links
  for insert with check (auth.uid() = user_id);

create policy "saved_links: update own" on public.saved_links
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "saved_links: delete own" on public.saved_links
  for delete using (auth.uid() = user_id);

-- ai_metadata (read-only history for the owning user; writes come from
-- the server using the service role, never directly from clients) --------
create policy "ai_metadata: select own" on public.ai_metadata
  for select using (auth.uid() = user_id);

-- extension_tokens (users manage their own tokens; the raw secret is
-- only ever returned once at creation time by a server action) -----------
create policy "extension_tokens: select own" on public.extension_tokens
  for select using (auth.uid() = user_id);

create policy "extension_tokens: insert own" on public.extension_tokens
  for insert with check (auth.uid() = user_id);

create policy "extension_tokens: update own" on public.extension_tokens
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "extension_tokens: delete own" on public.extension_tokens
  for delete using (auth.uid() = user_id);

-- item_events -------------------------------------------------------------
create policy "item_events: select own" on public.item_events
  for select using (auth.uid() = user_id);

-- ============================================================================
-- Storage — "items" bucket for user-uploaded clothing images
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('items', 'items', true)
on conflict (id) do nothing;

-- Path convention: items/{user_id}/{item_id}.{ext}
-- Anyone can view (bucket is public, for fast <img> delivery), but only
-- the owning user can write/delete inside their own folder.
create policy "items bucket: public read"
  on storage.objects for select
  using (bucket_id = 'items');

create policy "items bucket: owner insert"
  on storage.objects for insert
  with check (
    bucket_id = 'items'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "items bucket: owner update"
  on storage.objects for update
  using (
    bucket_id = 'items'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "items bucket: owner delete"
  on storage.objects for delete
  using (
    bucket_id = 'items'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "avatars bucket: public read"
  on storage.objects for select
  using (bucket_id = 'avatars');

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatars bucket: owner write"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

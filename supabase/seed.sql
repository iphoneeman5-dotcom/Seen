-- ============================================================================
-- Seen — local dev seed data
-- Run against your LOCAL Supabase instance only (`supabase db reset`).
-- Creates one demo user via auth.users so the app has data to render
-- on first run. Password: seen-demo-1234
-- ============================================================================

insert into auth.users (
  id, instance_id, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  aud, role
) values (
  '00000000-0000-0000-0000-000000000001',
  '00000000-0000-0000-0000-000000000000',
  'demo@seen.app',
  crypt('seen-demo-1234', gen_salt('bf')),
  now(),
  '{"provider":"email","providers":["email"]}',
  '{"full_name":"Demo User"}',
  now(), now(),
  'authenticated', 'authenticated'
) on conflict (id) do nothing;

-- profile row is created automatically by the on_auth_user_created trigger

update public.profiles set onboarded = true where id = '00000000-0000-0000-0000-000000000001';

insert into public.collections (id, user_id, name, description, is_favorite, position) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Fall Fits', 'Cold-weather inspiration', true, 0),
  ('10000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001', 'Wishlist', 'Things to buy', false, 1),
  ('10000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001', 'Streetwear', 'Everyday casual', false, 2)
on conflict do nothing;

insert into public.items (
  id, user_id, collection_id, source, source_url, store_name, image_url,
  title, price, brand, category, subcategory, color, color_hex, material,
  pattern, gender, price_estimate_low, price_estimate_high, ai_confidence,
  ai_processed_at, tags, is_favorite
) values
  ('20000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', 'instagram', 'https://instagram.com/p/demo1', 'Aritzia',
   'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800',
   'Oversized Wool Coat', 328.00, 'Aritzia', 'outerwear', 'coat', 'camel', '#C19A6B',
   'wool blend', 'solid', 'women', 300, 350, 0.94, now(), '{"coat","fall","oversized","camel"}', true),

  ('20000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000003', 'tiktok', 'https://tiktok.com/@demo/video/2', 'Nike',
   'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800',
   'Air Force 1 Low', 110.00, 'Nike', 'shoes', 'sneakers', 'white', '#FFFFFF',
   'leather', 'solid', 'unisex', 100, 120, 0.98, now(), '{"sneakers","classic","white"}', false),

  ('20000000-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000002', 'pinterest', 'https://pinterest.com/pin/3', 'Ganni',
   'https://images.unsplash.com/photo-1515372039744-b8f02a3ae446?w=800',
   'Printed Midi Dress', 245.00, 'Ganni', 'dresses', 'midi', 'multicolor', '#D94F70',
   'cotton', 'floral', 'women', 220, 260, 0.9, now(), '{"dress","floral","summer"}', true),

  ('20000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000003', 'chrome', 'https://store.example.com/p/4', 'Carhartt WIP',
   'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800',
   'Detroit Jacket', 198.00, 'Carhartt WIP', 'outerwear', 'jacket', 'brown', '#5C4033',
   'canvas', 'solid', 'men', 180, 220, 0.92, now(), '{"jacket","workwear","canvas"}', false)
on conflict (id) do nothing;

-- Backfill the many-to-many join table for the demo items above — the
-- migration's own INSERT...SELECT backfill (0007) only covers items that
-- already existed at migration time, which on a fresh `supabase db reset`
-- is none of them (seed data loads after migrations).
insert into public.collection_items (collection_id, item_id)
select collection_id, id from public.items where user_id = '00000000-0000-0000-0000-000000000001' and collection_id is not null
on conflict do nothing;

-- Auto Save stays off by default even for the demo account — matches the
-- real onboarding default (0008_auto_save_rules.sql).
insert into public.auto_save_settings (user_id, enabled) values
  ('00000000-0000-0000-0000-000000000001', false)
on conflict (user_id) do nothing;

insert into public.size_profiles (user_id, category, region, size_label, fit) values
  ('00000000-0000-0000-0000-000000000001', 'tops', 'US', 'M', 'relaxed'),
  ('00000000-0000-0000-0000-000000000001', 'shoes', 'US', '9', 'regular'),
  ('00000000-0000-0000-0000-000000000001', 'jeans', 'US', '32x30', 'regular')
on conflict (user_id, category) do nothing;

insert into public.brand_sizes (user_id, brand, category, region, size_label, note) values
  ('00000000-0000-0000-0000-000000000001', 'Nike', 'shoes', 'US', '9.5', 'Nike runs half a size small'),
  ('00000000-0000-0000-0000-000000000001', 'Levi''s', 'jeans', 'US', '32x30', null)
on conflict (user_id, brand, category) do nothing;

insert into public.follows (user_id, item_id, last_known_price, last_checked_at) values
  ('00000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 328.00, now())
on conflict (user_id, item_id) do nothing;

insert into public.outfits (id, user_id, name, occasion, description, cover_item_id, is_ai_generated) values
  ('30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000001', 'Weekend in the city', 'minimal',
   'Camel coat over a clean base — easy to layer as it gets colder.', '20000000-0000-0000-0000-000000000001', true)
on conflict (id) do nothing;

insert into public.outfit_items (outfit_id, item_id, role, position) values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'outerwear', 0),
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000002', 'shoes', 1)
on conflict do nothing;

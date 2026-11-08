begin;
create extension if not exists pgtap with schema extensions;
select plan(20);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

-- Fixtures (as postgres): customers A and B, a catalogue manager, a content editor.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'cat@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000e1', 'edit@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000c1', 'catalogue_manager'),
  ('00000000-0000-0000-0000-0000000000e1', 'content_editor');

insert into public.products (id, slug, name, status, archived_at) values
  ('10000000-0000-0000-0000-000000000001', 'demo-buggy', 'Demo Buggy', 'published', null),
  ('10000000-0000-0000-0000-000000000002', 'demo-draft', 'Demo Draft', 'draft', null),
  ('10000000-0000-0000-0000-000000000003', 'demo-archived', 'Demo Archived', 'published', now());
insert into public.product_variants (id, product_id, sku, colour, price_pesewas, stock_on_hand) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'DEMO-1-BLU', 'Blue', 125000, 5),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000002', 'DEMO-2-RED', 'Red', 99000, 1);
insert into public.reviews (product_id, user_id, rating, status) values
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 5, 'approved'),
  ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000b', 1, 'pending');

-- Schema rules
select throws_ok($$update public.product_variants set stock_reserved = 6 where sku = 'DEMO-1-BLU'$$,
  '23514', null, 'reserved stock cannot exceed stock on hand');
select throws_ok($$update public.product_variants set price_pesewas = -1 where sku = 'DEMO-1-BLU'$$,
  '23514', null, 'price cannot be negative');
select throws_ok($$update public.products set age_min_months = 60, age_max_months = 36 where slug = 'demo-buggy'$$,
  '23514', null, 'age range must be ordered');
select throws_ok($$update public.reviews set rating = 6 where status = 'approved'$$,
  '23514', null, 'rating is 1 to 5');

-- Anonymous visitor
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select results_eq($$select slug from public.products$$, $$values ('demo-buggy'::text)$$,
  'anon sees only published, unarchived products');
select results_eq($$select sku from public.product_variants$$, $$values ('DEMO-1-BLU'::text)$$,
  'anon sees only variants of visible products');
select is((select count(*) from public.reviews)::int, 1, 'anon sees only approved reviews');
select throws_ok($$insert into public.products (slug, name) values ('x', 'X')$$,
  '42501', null, 'anon cannot create products');

-- Customer A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.products (slug, name) values ('x', 'X')$$,
  '42501', null, 'customer cannot create products');
select lives_ok($$insert into public.wishlists (user_id, product_id) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001')$$,
  'customer can save to own wishlist');
select throws_ok($$insert into public.wishlists (user_id, product_id) values ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000001')$$,
  '42501', null, 'customer cannot write another customer''s wishlist');
select throws_ok($$insert into public.reviews (product_id, user_id, rating) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 5)$$,
  '42501', null, 'customer cannot post reviews until verified-buyer rule exists');

-- Customer B cannot see A's wishlist
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.wishlists)::int, 0, 'customer cannot see another customer''s wishlist');
select is((select count(*) from public.reviews)::int, 2, 'customer sees approved reviews plus own pending one');

-- Catalogue manager without MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.products (slug, name) values ('x', 'X')$$,
  '42501', null, 'catalogue manager without aal2 cannot create products');

-- Catalogue manager with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}', true);
select is((select count(*) from public.products)::int, 3, 'catalogue manager with aal2 sees drafts and archived');
select lives_ok($$insert into public.products (slug, name) values ('new-quad', 'New Quad')$$,
  'catalogue manager with aal2 can create products');
select throws_ok($$update public.product_variants set stock_on_hand = 100 where sku = 'DEMO-1-BLU'$$,
  '42501', null, 'catalogue manager cannot set stock directly');
select lives_ok($$update public.product_variants set price_pesewas = 130000 where sku = 'DEMO-1-BLU'$$,
  'catalogue manager can change price');

-- Content editor with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$insert into public.products (slug, name) values ('y', 'Y')$$,
  '42501', null, 'content editor cannot create products');

select * from finish();
rollback;

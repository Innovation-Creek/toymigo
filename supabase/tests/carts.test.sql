begin;
create extension if not exists pgtap with schema extensions;
select plan(9);
truncate auth.users, public.products cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated');
insert into public.products (id, slug, name, status) values
  ('10000000-0000-0000-0000-000000000001', 'live', 'Live', 'published'),
  ('10000000-0000-0000-0000-000000000002', 'hidden', 'Hidden', 'draft');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'L-1', 1000),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'L-2', 1000),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', 'H-1', 1000);

set local role anon;
select throws_ok($$select * from public.save_cart('[]')$$, '42501', null, 'anonymous visitors cannot save a cart');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select results_eq(
  $$select variant_id, quantity from public.save_cart('[{"variantId":"20000000-0000-0000-0000-000000000001","quantity":50},{"variantId":"20000000-0000-0000-0000-000000000002","quantity":2}]')$$,
  $$values ('20000000-0000-0000-0000-000000000001'::uuid, 10), ('20000000-0000-0000-0000-000000000002'::uuid, 2)$$,
  'saving stores the lines with quantities capped at 10');
select results_eq(
  $$select variant_id, quantity from public.save_cart('[{"variantId":"20000000-0000-0000-0000-000000000002","quantity":5}]', true) order by variant_id$$,
  $$values ('20000000-0000-0000-0000-000000000001'::uuid, 10), ('20000000-0000-0000-0000-000000000002'::uuid, 5)$$,
  'merging at sign-in keeps both carts'' items and the larger quantity');
select results_eq(
  $$select variant_id, quantity from public.save_cart('[{"variantId":"20000000-0000-0000-0000-000000000002","quantity":1}]')$$,
  $$values ('20000000-0000-0000-0000-000000000002'::uuid, 1)$$, 'a later save replaces the cart');
select is((select count(*) from public.save_cart('[{"variantId":"20000000-0000-0000-0000-000000000003","quantity":1},{"variantId":"20000000-0000-0000-0000-0000000000ff","quantity":1}]'))::int, 0,
  'unpublished and unknown variants are dropped');
select throws_ok($$select * from public.save_cart((select jsonb_agg(jsonb_build_object('variantId', gen_random_uuid(), 'quantity', 1)) from generate_series(1, 21)))$$,
  '22023', null, 'more than 20 lines is refused');
select throws_ok($$select * from public.save_cart('{}')$$, '22023', null, 'lines must be an array');

select * from public.save_cart('[{"variantId":"20000000-0000-0000-0000-000000000001","quantity":1}]');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*) from public.cart_items)::int, 0, 'customers cannot see another customer''s cart');

-- Checkout empties the saved cart, so the sign-in merge cannot bring paid items back.
reset role;
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api') on conflict (code) do nothing;
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 5);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama', '+233200000001', '1 St', 'Accra', 'Greater Accra');
select public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select is((select count(*) from public.cart_items)::int, 0, 'placing an order empties the saved cart');

select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(6);
truncate auth.users, public.products, public.carriers cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000ad', 'admin');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api');
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'p', 'Buggy', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'P-1', 100000);
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 10);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama', '+233200000001', '1 St', 'Accra', 'Greater Accra');

-- Two paid orders (2 units + 1 unit) and one unpaid order that must not count.
create temp table o1 as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":2}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from o1), 'R1', 203000, 'GHS', 'card', '{}');
create temp table o2 as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from o2), 'R2', 103000, 'GHS', 'card', '{}');
select public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$select public.sales_report(30)$$, '42501', null, 'customers cannot read the sales report');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select is(jsonb_array_length(public.sales_report(7) -> 'days'), 7, 'one row per day, including empty days');
select is((select sum((d ->> 'revenue_pesewas')::bigint) from jsonb_array_elements(public.sales_report(7) -> 'days') d), 306000::numeric, 'revenue counts only paid orders');
select is((select sum((d ->> 'orders')::int) from jsonb_array_elements(public.sales_report(7) -> 'days') d), 2::bigint, 'unpaid orders are not counted');
select is(public.sales_report(7) -> 'top_products' -> 0, '{"name": "Buggy", "units": 3, "revenue_pesewas": 300000}'::jsonb, 'best sellers by units');
select throws_ok($$select public.sales_report(0)$$, '22023', null, 'the period must be 1–366 days');

select * from finish();
rollback;

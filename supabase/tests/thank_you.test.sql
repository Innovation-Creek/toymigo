begin;
create extension if not exists pgtap with schema extensions;
select plan(11);
truncate auth.users, public.products, public.promotions, public.notifications cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated');
insert into public.products (id, slug, name, status) values
  ('10000000-0000-0000-0000-000000000001', 'demo-buggy', 'Demo Buggy', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'DEMO-1', 100000);
insert into public.inventory_movements (variant_id, reason, quantity) values
  ('20000000-0000-0000-0000-000000000001', 'restock', 10);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama Test', '+233200000001', '1 Demo St', 'Accra', 'Greater Accra'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Kofi Test', '+233200000002', '2 Demo St', 'Kumasi', 'Ashanti');

select results_eq($$select (select value from public.site_settings where key = 'thank_you_percent'),
                          (select value from public.site_settings where key = 'thank_you_valid_months')$$,
  $$values ('5'::jsonb, '6'::jsonb)$$, 'the thank-you code defaults to 5% for 6 months');

-- Deliver an order for customer A.
create temp table o1 as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from o1), 'REF-1', (select total_pesewas from o1), 'GHS', 'card', '{}');
update public.orders set status = 'packing' where id = (select id from o1);
update public.orders set status = 'ready_for_dispatch' where id = (select id from o1);
update public.orders set status = 'out_for_delivery' where id = (select id from o1);
select is((select count(*)::int from public.promotions), 0, 'no code before delivery');
update public.orders set status = 'delivered' where id = (select id from o1);

select results_eq($$select kind::text, value, max_uses, user_id from public.promotions where source_order_id = (select id from o1)$$,
  $$values ('percent', 5::bigint, 1, '00000000-0000-0000-0000-00000000000a'::uuid)$$,
  'delivery issues one single-use 5% code for that customer');
select ok((select ends_at between now() + interval '6 months' - interval '1 minute' and now() + interval '6 months' + interval '1 minute'
           from public.promotions where source_order_id = (select id from o1)), 'the code lasts 6 months');
select ok((select body like '%' || p.code || '%' from public.notifications n, public.promotions p
           where n.kind = 'thank_you_code' and n.user_id = '00000000-0000-0000-0000-00000000000a'),
  'the customer is told the code');

create temp table code as select code from public.promotions where source_order_id = (select id from o1);
grant select on code to authenticated;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is(public.promo_discount((select code from code), 100000), 5000::bigint, 'the owner sees the discount');
select is((select count(*)::int from public.promotions), 0, 'customers still cannot list promo codes');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","aal":"aal1"}', true);
select is(public.promo_discount((select code from code), 100000), null, 'another customer gets no discount from it');
reset role;

select throws_ok(format($$select public.create_order('00000000-0000-0000-0000-00000000000b',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000b', 'speedaf', 4500, %L, 'web')$$,
  (select code from code)), 'P0001', 'invalid_promo', 'another customer cannot check out with it');
select is((select discount_pesewas from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000,
  (select code from code), 'web')), 5000::bigint, 'the owner checks out with it');

-- Admin sets the percent to 0: no more codes.
update public.site_settings set value = '0' where key = 'thank_you_percent';
create temp table o2 as select * from public.create_order('00000000-0000-0000-0000-00000000000b',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000b', 'speedaf', 4500, null, 'web');
select public.mark_order_paid((select id from o2), 'REF-2', (select total_pesewas from o2), 'GHS', 'card', '{}');
update public.orders set status = 'packing' where id = (select id from o2);
update public.orders set status = 'ready_for_dispatch' where id = (select id from o2);
update public.orders set status = 'out_for_delivery' where id = (select id from o2);
update public.orders set status = 'delivered' where id = (select id from o2);
select is((select count(*)::int from public.promotions where source_order_id = (select id from o2)), 0, 'a 0% setting switches the codes off');

select * from finish();
rollback;

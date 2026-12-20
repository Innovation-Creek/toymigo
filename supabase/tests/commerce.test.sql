begin;
create extension if not exists pgtap with schema extensions;
select plan(35);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

-- Fixtures (as postgres)
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000f1', 'ful@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'cat@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000f1', 'fulfilment'),
  ('00000000-0000-0000-0000-0000000000c1', 'catalogue_manager');

insert into public.carriers (code, name, booking_mode) values
  ('yango', 'Yango', 'api'), ('speedaf', 'Speedaf Ghana', 'staff'), ('ghana_post_ems', 'EMS Ghana Post', 'staff')
on conflict (code) do nothing;
insert into public.products (id, slug, name, status) values
  ('10000000-0000-0000-0000-000000000001', 'demo-buggy', 'Demo Buggy', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'DEMO-1', 125000),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'DEMO-2', 50000);
insert into public.inventory_movements (variant_id, reason, quantity) values
  ('20000000-0000-0000-0000-000000000001', 'restock', 3),
  ('20000000-0000-0000-0000-000000000002', 'restock', 1);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama Test', '+233200000001', '1 Demo St', 'Accra', 'Greater Accra'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'Kofi Test', '+233200000002', '2 Demo St', 'Kumasi', 'Ashanti');
insert into public.promotions (code, kind, value, min_subtotal_pesewas) values ('DEMO10', 'percent', 10, 0);

-- Stock through movements
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-1'$$,
  $$values (3, 0)$$, 'restock movement raises stock on hand');
select throws_ok($$insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'correction', -10)$$,
  '23514', null, 'a movement cannot drive stock negative');

-- create_order
create temp table o1 as select * from public.create_order(
  '00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":2}]',
  '30000000-0000-0000-0000-00000000000a', 'yango', 3000, 'DEMO10', 'web');
select results_eq($$select subtotal_pesewas, discount_pesewas, delivery_fee_pesewas, total_pesewas, status::text from o1$$,
  $$values (250000::bigint, 25000::bigint, 3000::bigint, 228000::bigint, 'pending_payment'::text)$$,
  'create_order prices from the variant, applies the promo and adds delivery');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, 'NOPE', 'web')$$,
  'P0001', 'invalid_promo', 'create_order refuses a code that does not apply');
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-1'$$,
  $$values (3, 2)$$, 'create_order reserves stock');
select ok((select number from o1) ~ '^TM-[0-9]+$', 'order number looks like TM-1001');
select is((select shipping_address ->> 'city' from o1), 'Accra', 'shipping address is snapshotted');
select is((select count(*) from public.order_items where order_id = (select id from o1))::int, 1, 'order items created');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":2}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web')$$,
  'P0001', 'insufficient_stock', 'create_order refuses to oversell');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000002","quantity":1}]', '30000000-0000-0000-0000-00000000000b', 'speedaf', 3000, null, 'web')$$,
  'P0001', 'address_not_found', 'create_order rejects another customer''s address');
select is((select count(*) from public.order_events where order_id = (select id from o1))::int, 1,
  'order creation writes an order event');

-- mark_order_paid
select is(public.mark_order_paid((select id from o1), 'REF-1', 228000, 'GHS', 'mobile_money', '{}'), 'paid', 'mark_order_paid marks paid');
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-1'$$,
  $$values (1, 0)$$, 'payment commits reserved stock');
select is(public.mark_order_paid((select id from o1), 'REF-1', 228000, 'GHS', 'mobile_money', '{}'), 'already_paid', 'mark_order_paid is idempotent');
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-1'$$,
  $$values (1, 0)$$, 'second call does not commit stock twice');
select results_eq($$select carrier_code, status::text from public.deliveries where order_id = (select id from o1)$$,
  $$values ('yango'::text, 'pending'::text)$$, 'paid Yango order gets a pending delivery (booked when packed)');
select is((select uses_count from public.promotions where code = 'DEMO10'), 1, 'promo use counted once');

create temp table o2 as select * from public.create_order(
  '00000000-0000-0000-0000-00000000000b',
  '[{"variant_id":"20000000-0000-0000-0000-000000000002","quantity":1}]',
  '30000000-0000-0000-0000-00000000000b', 'speedaf', 4500, null, 'mobile');
select is(public.mark_order_paid((select id from o2), 'REF-2', 100, 'GHS', 'card', '{}'), 'on_hold', 'amount mismatch puts the order on hold');
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-2'$$,
  $$values (1, 1)$$, 'on-hold order keeps stock reserved, not committed');

-- Reservation expiry
create temp table o3 as select * from public.create_order(
  '00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]',
  '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
update public.orders set reservation_expires_at = now() - interval '1 minute' where id = (select id from o3);
select is(public.release_expired_reservations(), 1, 'one expired reservation released');
select is((select status::text from public.orders where id = (select id from o3)), 'payment_failed', 'expired order becomes payment_failed');
select results_eq($$select stock_on_hand, stock_reserved from public.product_variants where sku = 'DEMO-1'$$,
  $$values (1, 0)$$, 'released stock is available again');
select is(public.mark_order_paid((select id from o3), 'REF-3', (select total_pesewas from o3), 'GHS', 'card', '{}'), 'paid',
  'late payment re-reserves when stock is available');

-- State machine
select throws_ok($$update public.orders set status = 'delivered' where id = (select id from o1)$$,
  'P0001', null, 'illegal transition paid → delivered is rejected');

-- Customer access
grant select on o1, o2, o3 to authenticated;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.orders)::int, 2, 'customer sees only own orders');
select is((select count(*) from public.addresses)::int, 1, 'customer sees only own addresses');
update public.orders set status = 'cancelled' where id = (select id from o1);
select is((select status::text from public.orders where id = (select id from o1)), 'paid',
  'customer cannot change order status');
select throws_ok($$select public.create_order('00000000-0000-0000-0000-00000000000a', '[]', '30000000-0000-0000-0000-00000000000a', 'yango', 0, null, 'web')$$,
  '42501', null, 'customer cannot call create_order');
select lives_ok($$insert into public.reviews (product_id, user_id, rating) values ('10000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-00000000000a', 5)$$,
  'verified buyer can post a review');
update public.reviews set status = 'approved' where user_id = '00000000-0000-0000-0000-00000000000a';
select is((select status::text from public.reviews where user_id = '00000000-0000-0000-0000-00000000000a'), 'pending', 'customer cannot approve their own review');

-- Fulfilment staff with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$update public.orders set status = 'packing' where id = (select id from o1)$$, 'fulfilment can move paid → packing');
select throws_ok($$update public.orders set status = 'paid' where id = (select id from o2)$$,
  'P0001', null, 'staff cannot mark an order paid by hand');
select throws_ok($$select public.adjust_stock('20000000-0000-0000-0000-000000000001', 5, 'restock', null)$$,
  '42501', null, 'fulfilment cannot adjust stock');

-- Catalogue manager with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$select public.adjust_stock('20000000-0000-0000-0000-000000000001', 5, 'restock', 'delivery from supplier')$$,
  'catalogue manager can restock');
select lives_ok($$update public.reviews set status = 'approved' where user_id = '00000000-0000-0000-0000-00000000000a'$$, 'catalogue manager approves a review');

select * from finish();
rollback;

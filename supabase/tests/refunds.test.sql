begin;
create extension if not exists pgtap with schema extensions;
select plan(21);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.promotions, public.site_settings, public.carriers,
  public.audit_log, public.notifications cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c5', 's@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000c5', 'support'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin');
insert into public.site_settings (key, value, is_public) values ('refund_approval_threshold_pesewas', '50000', false);
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api');
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'p', 'P', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'P-1', 125000);
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 5);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama', '+233200000001', '1 St', 'Accra', 'Greater Accra');

-- A paid order of 128000 (125000 + 3000 delivery) and an unpaid one.
create temp table paid as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from paid), 'REF-P', 128000, 'GHS', 'card', '{}');
create temp table unpaid as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
-- Two more paid orders: one to split into small refunds, one bought by the support user themselves.
create temp table split as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from split), 'REF-S', 128000, 'GHS', 'card', '{}');
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-0000000000c5', '00000000-0000-0000-0000-0000000000c5', 'Staff', '+233200000005', '5 St', 'Accra', 'Greater Accra');
create temp table own as select * from public.create_order('00000000-0000-0000-0000-0000000000c5',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-0000000000c5', 'yango', 3000, null, 'web');
select public.mark_order_paid((select id from own), 'REF-O', 128000, 'GHS', 'card', '{}');
grant select on paid, unpaid, split, own to authenticated;

set local role authenticated;
-- Customer
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.refunds (order_id, amount_pesewas, requested_by) values ((select id from paid), 1000, '00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'customer cannot request a refund');

-- Support without MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.refunds (order_id, amount_pesewas, requested_by) values ((select id from paid), 1000, '00000000-0000-0000-0000-0000000000c5')$$,
  '42501', null, 'support without MFA cannot request a refund');

-- Support with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated","aal":"aal2"}', true);
insert into public.refunds (order_id, amount_pesewas, reason, requested_by)
  values ((select id from paid), 30000, 'small', '00000000-0000-0000-0000-0000000000c5');
select results_eq($$select status::text, approved_by from public.refunds where reason = 'small'$$,
  $$values ('approved'::text, '00000000-0000-0000-0000-0000000000c5'::uuid)$$, 'a refund at or below the threshold is approved by its requester');
insert into public.refunds (order_id, amount_pesewas, reason, requested_by)
  values ((select id from paid), 98000, 'large', '00000000-0000-0000-0000-0000000000c5');
select results_eq($$select status::text, approved_by from public.refunds where reason = 'large'$$,
  $$values ('requested'::text, null::uuid)$$, 'a refund above the threshold waits for an admin');
select is((select payment_id is not null from public.refunds where reason = 'large'), true, 'the refund is linked to the order''s payment');
select throws_ok($$insert into public.refunds (order_id, amount_pesewas, requested_by) values ((select id from paid), 1, '00000000-0000-0000-0000-0000000000c5')$$,
  'P0001', null, 'a refund cannot exceed what is still refundable');
select throws_ok($$insert into public.refunds (order_id, amount_pesewas, requested_by) values ((select id from unpaid), 1000, '00000000-0000-0000-0000-0000000000c5')$$,
  'P0001', null, 'an unpaid order cannot be refunded');
update public.refunds set status = 'approved' where reason = 'large';
select is((select status::text from public.refunds where reason = 'large'), 'requested', 'support cannot approve a refund');
insert into public.refunds (order_id, amount_pesewas, reason, requested_by) values
  ((select id from split), 30000, 'split-1', '00000000-0000-0000-0000-0000000000c5'),
  ((select id from split), 30000, 'split-2', '00000000-0000-0000-0000-0000000000c5');
select is((select status::text from public.refunds where reason = 'split-2'), 'requested',
  'small refunds that add up past the threshold wait for an admin');
insert into public.refunds (order_id, amount_pesewas, reason, requested_by)
  values ((select id from own), 1000, 'own order', '00000000-0000-0000-0000-0000000000c5');
select is((select status::text from public.refunds where reason = 'own order'), 'requested',
  'staff refunding their own order always wait for an admin');

-- Admin with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$update public.refunds set status = 'processed' where reason = 'large'$$,
  'P0001', null, 'staff cannot mark a refund sent');
update public.refunds set status = 'approved', approved_by = '00000000-0000-0000-0000-00000000000a' where reason = 'large';
select results_eq($$select status::text, approved_by from public.refunds where reason = 'large'$$,
  $$values ('approved'::text, '00000000-0000-0000-0000-0000000000ad'::uuid)$$, 'admin approves and is recorded as the approver');
select throws_ok($$update public.refunds set status = 'rejected' where reason = 'large'$$,
  'P0001', null, 'a decided refund cannot be decided again');
select throws_ok($$update public.orders set status = 'packing' where id = (select id from paid)$$,
  'P0001', null, 'an order refunded in full cannot be packed and shipped');

-- A refund whose Paystack outcome was unknown: an admin settles it after checking Paystack.
reset role;
update public.refunds set status = 'processing' where reason = 'split-1';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select public.resolve_refund((select id from public.refunds where reason = 'split-1'), false, null)$$,
  '42501', null, 'support cannot settle a stuck refund');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select public.resolve_refund((select id from public.refunds where reason = 'split-1'), false, null);
select is((select status::text from public.refunds where reason = 'split-1'), 'failed', 'an admin marks a stuck refund failed after checking Paystack');
select throws_ok($$select public.resolve_refund((select id from public.refunds where reason = 'large'), true, 'X')$$,
  'P0001', null, 'only a refund stuck in processing can be settled by hand');

-- refund-process (service role) settles them
reset role;
update public.refunds set status = 'processed' where reason = 'small';
select is((select status::text from public.orders where id = (select id from paid)), 'paid', 'a partial refund leaves the order status');
update public.refunds set status = 'processed' where reason = 'large';
select is((select status::text from public.orders where id = (select id from paid)), 'refunded', 'a full refund marks the order refunded');
select is((select count(*) from public.notifications where data ->> 'order_id' = (select id::text from paid) and title = 'Refund sent')::int, 1,
  'the customer is told the refund was sent');
select throws_ok($$insert into public.refunds (order_id, amount_pesewas) values ((select id from paid), 1)$$,
  'P0001', null, 'a refunded order cannot be refunded again');

select * from finish();
rollback;

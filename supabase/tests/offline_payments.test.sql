-- Offline payments (AD-27): pay by MoMo/bank before sending, or MoMo at the door. Only Admins confirm the money.
begin;
select plan(39);
truncate auth.users, public.products, public.promotions, public.site_settings, public.carriers, public.notifications cascade;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'), ('00000000-0000-0000-0000-00000000000b', 'b@example.com'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.com'), ('00000000-0000-0000-0000-0000000000ce', 'staff@example.com');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin'), ('00000000-0000-0000-0000-0000000000ce', 'support'),
  ('00000000-0000-0000-0000-0000000000ce', 'fulfilment');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api'), ('speedaf', 'Speedaf', 'staff');
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'p', 'P', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'P-1', 1000);
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 10);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A', '+233241234567', 'L', 'Accra', 'Greater Accra'),
  ('30000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-00000000000b', 'B', '+233241234568', 'L', 'Accra', 'Greater Accra');
insert into public.site_settings (key, value, is_public) values
  ('thank_you_percent', '5', false), ('thank_you_valid_months', '6', false), ('refund_approval_threshold_pesewas', '100000', false);

create temp table made (tag text primary key, id uuid);
grant all on made to authenticated;
create function pg_temp.place(p_tag text, p_method text, p_who text default 'a', p_carrier text default 'yango', p_qty int default 1) returns void
language sql as $$
  insert into made select p_tag, (public.create_offline_order(('00000000-0000-0000-0000-00000000000' || p_who)::uuid,
    jsonb_build_array(jsonb_build_object('variant_id', '20000000-0000-0000-0000-000000000001', 'quantity', p_qty)),
    ('30000000-0000-0000-0000-00000000000' || p_who)::uuid, p_carrier, 0, null, 'web', p_method)).id;
$$;
create function pg_temp.o(p_tag text) returns uuid language sql as $$ select id from made where tag = p_tag $$;
create function pg_temp.stock() returns text language sql as $$
  select stock_on_hand || '/' || stock_reserved from public.product_variants where sku = 'P-1' $$;
create function pg_temp.as_user(p_who text, p_aal text) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', '00000000-0000-0000-0000-0000000000' || p_who, 'role', 'authenticated', 'aal', p_aal)::text, true) $$;

-- Switched off until an Admin sets it up
select throws_ok($$select pg_temp.place('x', 'transfer')$$, 'method_unavailable', 'nothing is offered before it is set up');
insert into public.site_settings (key, value, is_public) values ('offline_payments',
  '{"transfer":true,"onDelivery":true,"momoNumber":"+233200000000","momoName":"ToyMigo","holdHours":24,"maxOnDeliveryPesewas":5000}', true);
select throws_ok($$select pg_temp.place('x', 'paystack')$$, 'method_unavailable', 'the online method does not go this way');

-- Pay first
select pg_temp.place('t1', 'transfer');
select results_eq($$select status::text, payment_method, reservation_expires_at between now() + interval '23 hours' and now() + interval '25 hours', paid_at is null
  from public.orders where id = pg_temp.o('t1')$$, $$values ('pending_payment', 'transfer', true, true)$$, 'a transfer order waits, holding stock for the set hours');
select is(pg_temp.stock(), '10/1', 'its unit is held, not sold');
select throws_ok($$select pg_temp.place('x', 'on_delivery')$$, 'open_offline_order', 'one unpaid offline order at a time');

set local role authenticated;
select pg_temp.as_user('0a', 'aal1');
select throws_ok($$select public.create_offline_order('00000000-0000-0000-0000-00000000000a', '[]', null, 'yango', 0, null, 'web', 'transfer')$$,
  '42501', null, 'customers cannot call it directly');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), 'MP1', 1000)$$, '42501', null, 'customers cannot confirm their own payment');
select pg_temp.as_user('ce', 'aal2');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), 'MP1', 1000)$$, '42501', null, 'support and fulfilment cannot confirm money');
select throws_ok($$update public.orders set status = 'packing' where id = pg_temp.o('t1')$$, 'P0001', null, 'staff cannot pack an order nobody paid for');
select pg_temp.as_user('ad', 'aal1');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), 'MP1', 1000)$$, '42501', null, 'admins need MFA');
select pg_temp.as_user('ad', 'aal2');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), 'MP1', 999)$$, 'amount_mismatch', 'a wrong amount is refused');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), ' ', 1000)$$, 'invalid_reference', 'a transaction ID is needed');
select is(public.confirm_offline_payment(pg_temp.o('t1'), ' mp1 ', 1000), 'paid', 'an admin confirms the money');
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t1'), 'MP2', 1000)$$, 'already_paid', 'an order is paid once');
reset role;
select results_eq($$select o.status::text, o.paid_at is not null, p.reference, p.channel, p.confirmed_by from public.orders o join public.payments p on p.order_id = o.id
  where o.id = pg_temp.o('t1')$$, $$values ('paid', true, 'OFFLINE-MP1', 'offline', '00000000-0000-0000-0000-0000000000ad'::uuid)$$, 'who confirmed it is recorded');
select is(pg_temp.stock(), '9/0', 'the unit is sold');
select is((select count(*)::int from public.deliveries where order_id = pg_temp.o('t1')), 1, 'its delivery is ready to book');

-- The same MoMo receipt can't pay for two orders; a late payment still works
select pg_temp.place('t2', 'transfer');
update public.orders set reservation_expires_at = now() - interval '1 minute' where id = pg_temp.o('t2');
select is(public.release_expired_reservations(), 1, 'an unpaid transfer order ends after the hold');
set local role authenticated;
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('t2'), 'MP1', 1000)$$, 'reference_used', 'one transaction ID cannot pay for two orders');
select is(public.confirm_offline_payment(pg_temp.o('t2'), 'MP2', 1000), 'paid', 'money that comes late is still accepted while stock lasts');
reset role;

-- The console order page reads who confirmed (payments has column-level grants)
set local role authenticated;
select is((select confirmed_by from public.payments where reference = 'OFFLINE-MP2'), '00000000-0000-0000-0000-0000000000ad'::uuid,
  'staff can see who confirmed the payment');
reset role;

-- Paid too late, sold out, refunded: that customer owes nothing
savepoint sold_out;
select pg_temp.place('t3', 'transfer', 'b');
update public.orders set reservation_expires_at = now() - interval '1 minute' where id = pg_temp.o('t3');
select public.release_expired_reservations();
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'correction', -8);
set local role authenticated;
select is(public.confirm_offline_payment(pg_temp.o('t3'), 'MP5', 1000), 'on_hold', 'late money for a sold-out toy puts the order on hold');
reset role;
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 8);
select lives_ok($$select pg_temp.place('t4', 'transfer', 'b')$$, 'a customer whose money arrived can order offline again');
update public.orders set status = 'cancelled' where id = pg_temp.o('t4');
update public.orders set status = 'refunded' where id = pg_temp.o('t3');
select lives_ok($$select pg_temp.place('t5', 'transfer', 'b')$$, 'and so can one who was refunded');
rollback to sold_out;

-- Pay on delivery
select throws_ok($$select pg_temp.place('x', 'on_delivery', 'a', 'speedaf')$$, 'method_unavailable', 'pay on delivery is for Accra only');
select throws_ok($$select pg_temp.place('x', 'on_delivery', 'a', 'yango', 6)$$, 'over_delivery_limit', 'not above the limit');
select pg_temp.place('d1', 'on_delivery');
select results_eq($$select status::text, paid_at is null, reservation_expires_at is null, (select count(*)::int from public.deliveries d where d.order_id = o.id)
  from public.orders o where id = pg_temp.o('d1')$$, $$values ('packing', true, true, 1)$$, 'it goes straight to packing, unpaid');
select is(pg_temp.stock(), '8/1', 'its unit is held until the money comes');
select is((select count(*)::int from public.notifications where kind = 'order_paid' and data ->> 'order_id' = pg_temp.o('d1')::text), 0, 'nobody is told it was paid');
update public.orders set status = 'ready_for_dispatch' where id = pg_temp.o('d1');
update public.orders set status = 'out_for_delivery' where id = pg_temp.o('d1');
update public.orders set status = 'delivered' where id = pg_temp.o('d1');
select is((select count(*)::int from public.promotions where source_order_id = pg_temp.o('d1')), 0, 'no thank-you code before it is paid');
set local role authenticated;
select is(public.confirm_offline_payment(pg_temp.o('d1'), 'MP3', 1000), 'paid', 'an admin confirms the money at the door');
reset role;
select results_eq($$select status::text, paid_at is not null from public.orders where id = pg_temp.o('d1')$$, $$values ('delivered', true)$$, 'the order keeps its delivery status');
select is(pg_temp.stock(), '7/0', 'the unit is sold');
select is((select count(*)::int from public.promotions where source_order_id = pg_temp.o('d1')), 1, 'the thank-you code comes with the payment');

-- Refused at the door
select pg_temp.place('d2', 'on_delivery', 'b');
update public.orders set status = 'cancelled' where id = pg_temp.o('d2');
select is(pg_temp.stock(), '7/0', 'cancelling a refused order puts its unit back on sale');

-- Paystack orders are out of reach
insert into made select 'p1', (public.create_order('00000000-0000-0000-0000-00000000000b',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000b', 'yango', 0, null, 'web')).id;
set local role authenticated;
select throws_ok($$select public.confirm_offline_payment(pg_temp.o('p1'), 'MP9', 1000)$$, 'not_offline', 'only Paystack can mark a Paystack order paid');

-- Refunds go back by hand
insert into public.refunds (order_id, amount_pesewas, reason, requested_by) values (pg_temp.o('d1'), 1000, 'faulty', auth.uid());
select lives_ok($$select public.resolve_refund((select id from public.refunds where order_id = pg_temp.o('d1')), true, 'MP4')$$,
  'an admin records an offline refund without Paystack');
select is((select status::text from public.orders where id = pg_temp.o('d1')), 'refunded', 'which refunds the order');
reset role;
select public.mark_order_paid(pg_temp.o('p1'), 'REF-P', 1000, 'GHS', 'card', '{}');
set local role authenticated;
insert into public.refunds (order_id, amount_pesewas, reason, requested_by) values (pg_temp.o('p1'), 1000, 'faulty', auth.uid());
select throws_ok($$select public.resolve_refund((select id from public.refunds where order_id = pg_temp.o('p1')), true, 'X')$$, 'P0001', null,
  'a Paystack refund cannot skip Paystack');
reset role;

select * from finish();
rollback;

begin;
create extension if not exists pgtap with schema extensions;
select plan(10);
truncate auth.users, public.products, public.carriers cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000ad', 'admin');
update auth.users set phone = '233200000001' where id = '00000000-0000-0000-0000-00000000000a';
insert into auth.identities (provider_id, user_id, identity_data, provider) values ('a@example.test', '00000000-0000-0000-0000-00000000000a', '{"email":"a@example.test"}', 'email');
update public.profiles set full_name = 'Ama', phone = '+233200000001', expo_push_token = 'ExponentPushToken[x]', child_age_groups = '{3-5}'
  where id = '00000000-0000-0000-0000-00000000000a';
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api');
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'p', 'P', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'P-1', 1000);
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 5);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama', '+233200000001', '1 St', 'Accra', 'Greater Accra');
insert into public.wishlists (user_id, product_id) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001');
insert into public.product_alerts (user_id, product_id, kind) values ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'price_drop');
create temp table o as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 3000, null, 'web');

select throws_ok($$select public.erase_customer_data('00000000-0000-0000-0000-00000000000a')$$,
  'P0001', 'order_in_progress', 'an order in progress blocks deletion');
update public.orders set status = 'payment_failed' where id = (select id from o);
select is(public.erase_customer_data('00000000-0000-0000-0000-00000000000a'), 'has_orders', 'a customer with past orders is erased but kept for the order records');
select results_eq($$select full_name, phone, expo_push_token, cardinality(child_age_groups) from public.profiles where id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values (null::text, null::text, null::text, 0)$$, 'profile details are wiped');
select is((select count(*) from public.addresses where user_id = '00000000-0000-0000-0000-00000000000a')::int
  + (select count(*) from public.wishlists where user_id = '00000000-0000-0000-0000-00000000000a')::int
  + (select count(*) from public.product_alerts where user_id = '00000000-0000-0000-0000-00000000000a')::int, 0, 'addresses, wishlist and alerts are deleted');
select is((select shipping_address ->> 'city' from public.orders where id = (select id from o)), 'Accra', 'the order keeps its delivery snapshot');
select results_eq($$select email like 'deleted-%@deleted.invalid', phone is null, banned_until = 'infinity' from auth.users where id = '00000000-0000-0000-0000-00000000000a'$$,
  $$values (true, true, true)$$, 'the sign-in email and phone are erased and the login is blocked');
select is((select count(*) from auth.identities where user_id = '00000000-0000-0000-0000-00000000000a')::int, 0, 'sign-in identities are removed');
select is(public.erase_customer_data('00000000-0000-0000-0000-00000000000b'), 'no_orders', 'a customer without orders can be deleted outright');
select throws_ok($$select public.erase_customer_data('00000000-0000-0000-0000-0000000000ad')$$,
  'P0001', 'staff_account', 'staff accounts are not deleted this way');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select throws_ok($$select public.erase_customer_data('00000000-0000-0000-0000-00000000000a')$$,
  '42501', null, 'customers cannot call it directly');

select * from finish();
rollback;

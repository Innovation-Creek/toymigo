begin;
create extension if not exists pgtap with schema extensions;
select plan(9);
truncate auth.users, public.products cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'cat@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000c1', 'catalogue_manager');
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'buggy', 'Buggy', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'B-1', 100000);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
select lives_ok($$insert into public.product_alerts (user_id, product_id, kind) values
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'back_in_stock'),
  ('00000000-0000-0000-0000-00000000000a', '10000000-0000-0000-0000-000000000001', 'price_drop')$$, 'a customer sets alerts on a product');
select throws_ok($$insert into public.product_alerts (user_id, product_id, kind) values
  ('00000000-0000-0000-0000-00000000000b', '10000000-0000-0000-0000-000000000001', 'price_drop')$$, '42501', null, 'a customer cannot set alerts for someone else');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated"}', true);
select is((select count(*) from public.product_alerts)::int, 0, 'customers see only their own alerts');

-- Catalogue manager restocks and lowers the price.
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}', true);
select public.adjust_stock('20000000-0000-0000-0000-000000000001', 3, 'restock', null);
reset role;
select is((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000a' and kind = 'back_in_stock')::int, 1, 'restocking a sold-out ride-on alerts the customer');
select is((select count(*) from public.product_alerts where kind = 'back_in_stock')::int, 0, 'the back-in-stock alert is used up');
select public.adjust_stock('20000000-0000-0000-0000-000000000001', 2, 'restock', null) from (select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}', true)) x;
select is((select count(*) from public.notifications where kind = 'back_in_stock')::int, 1, 'a second restock sends nothing more');
update public.product_variants set price_pesewas = 120000 where id = '20000000-0000-0000-0000-000000000001';
select is((select count(*) from public.notifications where kind = 'price_drop')::int, 0, 'a price rise sends nothing');
update public.product_variants set price_pesewas = 90000 where id = '20000000-0000-0000-0000-000000000001';
select is((select count(*) from public.notifications where kind = 'price_drop')::int, 1, 'a price drop alerts the customer');
select is((select data ->> 'product_slug' from public.notifications where kind = 'price_drop'), 'buggy', 'the alert says which ride-on');

select * from finish();
rollback;

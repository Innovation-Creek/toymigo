begin;
create extension if not exists pgtap with schema extensions;
select plan(14);
truncate auth.users, public.promotions cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c1', 'cat@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000c1', 'catalogue_manager'), ('00000000-0000-0000-0000-0000000000ad', 'admin');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.promotions (code, kind, value) values ('FREE50', 'percent', 50)$$, '42501', null, 'customers cannot create promo codes');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$insert into public.promotions (code, kind, value) values ('CAT10', 'percent', 10)$$, '42501', null, 'non-admin staff cannot create promo codes');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal1"}', true);
select throws_ok($$insert into public.promotions (code, kind, value) values ('NOMFA', 'percent', 10)$$, '42501', null, 'admin without MFA cannot create promo codes');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select lives_ok($$insert into public.promotions (code, kind, value, max_uses) values ('XMAS20', 'percent', 20, 100)$$, 'admin with MFA creates a promo code');
select lives_ok($$update public.promotions set is_active = false where code = 'XMAS20'$$, 'admin switches a code off');
select throws_ok($$update public.promotions set uses_count = 0 where code = 'XMAS20'$$, '42501', null, 'nobody resets the use count by hand');
select throws_ok($$delete from public.promotions where code = 'XMAS20'$$, '42501', null, 'promo codes are never deleted');
select throws_ok($$insert into public.promotions (code, kind, value, starts_at, ends_at) values ('BACK', 'fixed', 1000, now(), now() - interval '1 day')$$,
  '23514', null, 'a promotion cannot end before it starts');

-- Checkout preview: the same rule create_order applies.
reset role;
insert into public.promotions (code, kind, value, min_subtotal_pesewas) values
  ('TEN', 'percent', 10, 0), ('GIFT50', 'fixed', 5000, 100000);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is(public.promo_discount('ten', 250000), 25000::bigint, 'a percent code previews its discount (any case)');
select is(public.promo_discount('GIFT50', 150000), 5000::bigint, 'an amount-off code previews its discount');
select is(public.promo_discount('GIFT50', 99999), null, 'below the minimum order there is no discount');
select is(public.promo_discount('XMAS20', 250000), null, 'a switched-off code gives no discount');
select is(public.promo_discount('NOPE', 250000), null, 'an unknown code gives no discount');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select public.promo_discount('TEN', 1000)$$, '42501', null, 'signed-out visitors cannot try codes');

select * from finish();
rollback;

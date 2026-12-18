begin;
create extension if not exists pgtap with schema extensions;
select plan(8);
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

select * from finish();
rollback;

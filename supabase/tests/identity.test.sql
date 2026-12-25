begin;
create extension if not exists pgtap with schema extensions;
select plan(25);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

-- Fixtures: two customers, a support agent, an admin. Profiles come from the sign-up trigger.
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000005a', 'support@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-00000000005a', 'support'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin');

select is((select count(*) from public.profiles)::int, 4, 'sign-up trigger creates a profile per user');
select throws_ok(
  $$update public.profiles set phone = '0241234567' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'phone must be E.164');
select is(
  (select count(*) from pg_tables t join pg_class c on c.relname = t.tablename and c.relnamespace = 'public'::regnamespace
   where t.schemaname = 'public' and not c.relrowsecurity)::int,
  0, 'every public table has RLS enabled');

-- Sign-up name: customers type it, so a bad one must never stop the account being created.
insert into auth.users (id, email, aud, role, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000c1', 'c1@example.test', 'authenticated', 'authenticated', '{"full_name":"  Ama Mensah "}'),
  ('00000000-0000-0000-0000-0000000000c2', 'c2@example.test', 'authenticated', 'authenticated', '{"full_name":"   "}'),
  ('00000000-0000-0000-0000-0000000000c3', 'c3@example.test', 'authenticated', 'authenticated', jsonb_build_object('full_name', repeat('é', 500))),
  ('00000000-0000-0000-0000-0000000000c4', 'c4@example.test', 'authenticated', 'authenticated', '{"full_name":"Kofi","role":"admin"}');
select is((select full_name from public.profiles where email = 'c1@example.test'), 'Ama Mensah', 'the name typed at sign-up is saved, trimmed');
select is((select full_name from public.profiles where email = 'c2@example.test'), null, 'a blank sign-up name is stored as no name');
select is((select char_length(full_name) from public.profiles where email = 'c3@example.test'), 120, 'an over-long sign-up name is cut, not refused');
select is((select count(*) from public.staff_roles where user_id = '00000000-0000-0000-0000-0000000000c4')::int, 0, 'sign-up data cannot grant a staff role');
delete from auth.users where email like 'c_@example.test';

-- Anonymous
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from public.profiles)::int, 0, 'anon sees no profiles');
select is((select count(*) from public.staff_roles)::int, 0, 'anon sees no staff roles');
select ok(not public.can('admin'), 'anon can call can() and gets false');
select throws_ok($$update public.profiles set city = 'Accra'$$, '42501', null, 'anon cannot edit profiles');

-- Customer A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.profiles)::int, 1, 'customer sees only own profile');
update public.profiles set full_name = 'Ama Test' where id = '00000000-0000-0000-0000-00000000000a';
update public.profiles set full_name = 'Hacked' where id = '00000000-0000-0000-0000-00000000000b';
select lives_ok(
  $$update public.profiles set city = 'Accra', child_age_groups = '{3-5,6-8}' where id = '00000000-0000-0000-0000-00000000000a'$$,
  'customer can set own city and children''s age groups');
update public.profiles set city = 'Hacked' where id = '00000000-0000-0000-0000-00000000000b';
select throws_ok(
  $$update public.profiles set child_age_groups = '{2010-05-04}' where id = '00000000-0000-0000-0000-00000000000a'$$,
  '23514', null, 'age groups accept only the fixed ranges (no birthdays)');
select throws_ok(
  $$insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000a', 'admin')$$,
  '42501', null, 'customer cannot grant themselves a staff role');
select ok(not public.is_staff(), 'customer is not staff');

-- Support agent without MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000005a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.profiles)::int, 1, 'staff without aal2 sees only own profile');
select ok(not public.can('support'), 'can() is false without aal2');

-- Support agent with MFA
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000005a","role":"authenticated","aal":"aal2"}', true);
select is((select count(*) from public.profiles)::int, 4, 'support with aal2 reads all profiles');
select ok(not public.can('catalogue_manager'), 'support does not hold other roles');

-- Admin without MFA cannot grant roles; with MFA can
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal1"}', true);
select throws_ok(
  $$insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'support')$$,
  '42501', null, 'admin without aal2 cannot grant roles');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select ok(public.can('catalogue_manager'), 'admin implies every role');
select lives_ok(
  $$insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-00000000000b', 'support')$$,
  'admin with aal2 can grant roles');

reset role;
select results_eq(
  $$select full_name from public.profiles where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') order by id$$,
  $$values ('Ama Test'::text), (null::text)$$,
  'customer updated own profile but not another customer''s');
select results_eq(
  $$select city, child_age_groups from public.profiles where id in ('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000b') order by id$$,
  $$values ('Accra'::text, '{3-5,6-8}'::text[]), (null::text, '{}'::text[])$$,
  'customer set own city and age groups but not another customer''s');

select * from finish();
rollback;

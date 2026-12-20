begin;
create extension if not exists pgtap with schema extensions;
select plan(4);
truncate auth.users, public.delivery_zones cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000c5', 'support@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000c5', 'support'), ('00000000-0000-0000-0000-0000000000ad', 'admin');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api') on conflict (code) do nothing;
insert into public.delivery_zones (name, carrier_code, polygon) values
  ('Accra', 'yango', '{"type":"Polygon","coordinates":[[[-0.35,5.52],[-0.35,5.72],[-0.05,5.72],[-0.35,5.52]]]}');

create temp table wider as select '{"type":"Polygon","coordinates":[[[-0.4,5.5],[-0.4,5.8],[0.0,5.8],[-0.4,5.5]]]}'::jsonb as p;
grant select on wider to authenticated;
set local role authenticated;

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);
update public.delivery_zones set polygon = (select p from wider);
select is((select polygon -> 'coordinates' -> 0 -> 0 ->> 0 from public.delivery_zones), '-0.35', 'customers cannot move the Accra zone');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c5","role":"authenticated","aal":"aal2"}', true);
update public.delivery_zones set polygon = (select p from wider);
select is((select polygon -> 'coordinates' -> 0 -> 0 ->> 0 from public.delivery_zones), '-0.35', 'support staff cannot move the Accra zone');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal1"}', true);
update public.delivery_zones set polygon = (select p from wider);
select is((select polygon -> 'coordinates' -> 0 -> 0 ->> 0 from public.delivery_zones), '-0.35', 'an admin without MFA cannot move the Accra zone');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
update public.delivery_zones set polygon = (select p from wider);
select is((select polygon -> 'coordinates' -> 0 -> 0 ->> 0 from public.delivery_zones), '-0.4', 'an admin with MFA redraws the Accra zone');

select * from finish();
rollback;

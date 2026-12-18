begin;
create extension if not exists pgtap with schema extensions;
select plan(19);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'b@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000ad', 'admin');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api') on conflict (code) do nothing;
insert into public.products (id, slug, name, status) values ('10000000-0000-0000-0000-000000000001', 'p', 'P', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'P-1', 1000);
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'restock', 2);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'A', '+233200000001', 'x', 'Accra', 'Greater Accra');

insert into public.webhook_events (provider, event_id, payload) values ('paystack', 'evt-1', '{}');
select throws_ok($$insert into public.webhook_events (provider, event_id, payload) values ('paystack', 'evt-1', '{}')$$,
  '23505', null, 'duplicate webhook events are rejected');

create temp table o1 as select * from public.create_order('00000000-0000-0000-0000-00000000000a',
  '[{"variant_id":"20000000-0000-0000-0000-000000000001","quantity":1}]', '30000000-0000-0000-0000-00000000000a', 'yango', 0, null, 'web');
select public.mark_order_paid((select id from o1), 'REF-P', 1000, 'GHS', 'card', '{}');
select is((select count(*) from public.notifications where user_id = '00000000-0000-0000-0000-00000000000a' and kind = 'order_paid')::int,
  1, 'paying an order notifies the customer');

select ok(exists (select 1 from storage.buckets where id = 'product-media' and public), 'public product-media bucket exists');
select ok(exists (select 1 from storage.buckets where id = 'content-media' and public), 'public content-media bucket exists');

insert into storage.objects (bucket_id, name) values ('product-media', 'test-photo.png'), ('content-media', 'test-banner.png');

-- Staff without MFA can't list image files (so can't delete them either)
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from storage.objects where name like 'test-%')::int, 0, 'staff without aal2 cannot list image files');

-- Admin price change is audited with the actor
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
update public.product_variants set price_pesewas = 1200 where sku = 'P-1';
select results_eq($$select actor_id, (changes -> 'price_pesewas' ->> 'new')::bigint from public.audit_log
  where table_name = 'product_variants' and operation = 'UPDATE' and changes ? 'price_pesewas'$$,
  $$values ('00000000-0000-0000-0000-0000000000ad'::uuid, 1200::bigint)$$, 'price change is audited with actor and new value');
select ok((select count(*) from public.audit_log) > 0, 'admin with aal2 reads the audit log');
select is((select count(*) from storage.objects where name like 'test-%')::int, 2, 'staff with aal2 can list product and content image files');

-- Customers
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.audit_log)::int, 0, 'customer cannot read the audit log');
select is((select count(*) from storage.objects where name like 'test-%')::int, 0, 'customer cannot list image files');
select ok((select count(*) from public.notifications) >= 1, 'customer sees own notifications');
update public.notifications set read_at = now();
select is((select count(*) from public.notifications where read_at is null)::int, 0, 'customer can mark notifications read');
select throws_ok($$update public.notifications set body = 'x'$$, '42501', null, 'customer cannot edit notification text');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000b","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.notifications)::int, 0, 'customer cannot see another customer''s notifications');

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select is((select count(*) from storage.objects where name like 'test-%')::int, 0, 'anon cannot list image files');

reset role;
-- Scheduled queue workers
select set_eq(
  $$select jobname from cron.job where jobname in ('payments-reconcile', 'notify', 'delivery-sync')$$,
  array['payments-reconcile', 'notify', 'delivery-sync'], 'queue workers are scheduled');
delete from vault.secrets where name in ('functions_url', 'cron_secret');
select is(jobs.call_function('notify'), null::bigint, 'without Vault secrets the job sends nothing');
set local role authenticated;
select throws_ok($$select jobs.call_function('notify')$$, '42501', null, 'customers cannot trigger queue workers');
reset role;
set local role anon;
select throws_ok($$select jobs.call_function('notify')$$, '42501', null, 'anonymous users cannot trigger queue workers');
reset role;

select * from finish();
rollback;

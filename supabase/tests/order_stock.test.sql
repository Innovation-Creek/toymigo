begin;
create extension if not exists pgtap with schema extensions;
select plan(11);
-- Start from an empty dataset; the rollback at the end restores the seed.
truncate auth.users, public.products, public.categories, public.brands, public.collections, public.promotions,
  public.pages, public.banners, public.announcements, public.home_sections, public.site_settings, public.faqs,
  public.carriers, public.content_revisions, public.audit_log, public.notifications, public.webhook_events cascade;

insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.test', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-0000000000f1', 'ful@example.test', 'authenticated', 'authenticated');
insert into public.staff_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000f1', 'fulfilment');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api');
insert into public.products (id, slug, name, status) values
  ('10000000-0000-0000-0000-000000000001', 'demo-buggy', 'Demo Buggy', 'published');
insert into public.product_variants (id, product_id, sku, price_pesewas) values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'DEMO-1', 1000);
insert into public.inventory_movements (variant_id, reason, quantity) values
  ('20000000-0000-0000-0000-000000000001', 'restock', 10);
insert into public.addresses (id, user_id, recipient_name, recipient_phone, line1, city, region) values
  ('30000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a', 'Ama Test', '+233200000001', '1 Demo St', 'Accra', 'Greater Accra');

create function pg_temp.new_order(p_quantity int) returns uuid language sql as $$
  select id from public.create_order('00000000-0000-0000-0000-00000000000a',
    jsonb_build_array(jsonb_build_object('variant_id', '20000000-0000-0000-0000-000000000001', 'quantity', p_quantity)),
    '30000000-0000-0000-0000-00000000000a', 'yango', 0, null, 'web');
$$;
create function pg_temp.stock() returns text language sql as $$
  select stock_on_hand || ' on hand, ' || stock_reserved || ' reserved' from public.product_variants where sku = 'DEMO-1';
$$;
create temp table o as select pg_temp.new_order(1) as other, pg_temp.new_order(2) as unpaid;
grant select on o to authenticated;
select is(pg_temp.stock(), '10 on hand, 3 reserved', 'two unpaid orders reserve their units');

-- Staff cancel an unpaid order from the console
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1","role":"authenticated","aal":"aal2"}', true);
set local role authenticated;
update public.orders set status = 'cancelled' where id = (select unpaid from o);
reset role;
select is(pg_temp.stock(), '10 on hand, 1 reserved', 'cancelling an unpaid order frees its units and no one else''s');
select is((select created_by from public.inventory_movements where order_id = (select unpaid from o) and reason = 'release'),
  '00000000-0000-0000-0000-0000000000f1'::uuid, 'the release is recorded against the staff member who cancelled');
update public.orders set reservation_expires_at = now() - interval '1 hour' where id = (select unpaid from o);
select is(public.release_expired_reservations(), 0, 'the expiry job leaves a cancelled order alone');
select is(public.mark_order_paid((select unpaid from o), 'REF-LATE', 2000, 'GHS', 'card', '{}'), 'needs_refund',
  'money arriving after the cancel still needs a refund');
update public.orders set status = 'refunded' where id = (select unpaid from o);
select is(pg_temp.stock(), '10 on hand, 1 reserved', 'refunding a cancelled order does not free units twice');

-- Paid the wrong amount: on hold, still reserved
create temp table h as select pg_temp.new_order(2) as cancelled, pg_temp.new_order(3) as refunded;
select public.mark_order_paid((select cancelled from h), 'REF-H1', 5, 'GHS', 'card', '{}');
select public.mark_order_paid((select refunded from h), 'REF-H2', 5, 'GHS', 'card', '{}');
update public.orders set status = 'cancelled' where id = (select cancelled from h);
select is(pg_temp.stock(), '10 on hand, 4 reserved', 'cancelling an on-hold order frees its units');
update public.orders set status = 'refunded' where id = (select refunded from h);
select is(pg_temp.stock(), '10 on hand, 1 reserved', 'refunding an on-hold order frees its units');

-- Paid: the units were sold, so staff decide whether they come back
create temp table p as select pg_temp.new_order(4) as id;
select public.mark_order_paid((select id from p), 'REF-P', 4000, 'GHS', 'card', '{}');
update public.orders set status = 'cancelled' where id = (select id from p);
select is(pg_temp.stock(), '6 on hand, 1 reserved', 'cancelling a paid order leaves its sold units for staff to return');

-- Expired, then paid late after the units went to someone else: on hold with nothing reserved
create temp table l as select pg_temp.new_order(5) as id;
update public.orders set reservation_expires_at = now() - interval '1 hour' where id = (select id from l);
select public.release_expired_reservations();
insert into public.inventory_movements (variant_id, reason, quantity) values ('20000000-0000-0000-0000-000000000001', 'correction', -4);
select is(public.mark_order_paid((select id from l), 'REF-L', 5000, 'GHS', 'card', '{}'), 'on_hold', 'a late payment without stock goes on hold');
update public.orders set status = 'cancelled' where id = (select id from l);
select is(pg_temp.stock(), '2 on hand, 1 reserved', 'cancelling it frees nothing, as its units were already released');

select * from finish();
rollback;

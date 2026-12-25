-- WhatsApp order updates (AD-26): queued only with consent, when switched on, for updates that have a template.
begin;
select plan(20);
truncate auth.users, public.products, public.promotions, public.site_settings, public.carriers,
  public.notifications cascade;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com'), ('00000000-0000-0000-0000-0000000000ad', 'admin@example.com'),
  ('00000000-0000-0000-0000-0000000000ce', 'support@example.com');
insert into public.staff_roles (user_id, role) values
  ('00000000-0000-0000-0000-0000000000ad', 'admin'), ('00000000-0000-0000-0000-0000000000ce', 'support');
insert into public.carriers (code, name, booking_mode) values ('yango', 'Yango', 'api');

create function pg_temp.new_order(p_number text, p_opt_in boolean) returns uuid language sql as $$
  insert into public.orders (number, user_id, channel, subtotal_pesewas, delivery_fee_pesewas, total_pesewas, carrier_code,
    shipping_address, whatsapp_opt_in)
  values (p_number, '00000000-0000-0000-0000-00000000000a', 'web', 1000, 0, 1000, 'yango',
    '{"recipient_phone":"+233241234567"}', p_opt_in) returning id;
$$;
create function pg_temp.whatsapps(p_number text) returns bigint language sql as $$
  select count(*) from public.notifications where channel = 'whatsapp' and data ->> 'number' = p_number;
$$;
create function pg_temp.set_config(p_on boolean, p_templates jsonb) returns void language sql as $$
  insert into public.site_settings (key, value, is_public) values
    ('whatsapp_updates_enabled', to_jsonb(p_on), true),
    ('whatsapp_updates', jsonb_build_object('phoneNumberId', '102290129340398', 'language', 'en', 'templates', p_templates), false)
  on conflict (key) do update set value = excluded.value;
$$;

select col_default_is('public', 'orders', 'whatsapp_opt_in', 'false', 'customers are not opted in by default');

-- Nothing set up yet
select pg_temp.new_order('W-0', true);
update public.orders set status = 'paid' where number = 'W-0';
select is(pg_temp.whatsapps('W-0'), 0::bigint, 'no WhatsApp message before it is set up');

select pg_temp.set_config(false, '{"order_paid":"order_paid"}');
select pg_temp.new_order('W-1', true);
update public.orders set status = 'paid' where number = 'W-1';
select is(pg_temp.whatsapps('W-1'), 0::bigint, 'no WhatsApp message while switched off');

select pg_temp.set_config(true, '{"order_paid":"order_paid","order_refunded":"order_refunded"}');
select pg_temp.new_order('W-2', true);
update public.orders set status = 'paid' where number = 'W-2';
select is(pg_temp.whatsapps('W-2'), 1::bigint, 'an opted-in customer gets a WhatsApp message');
select is((select kind || ' ' || status from public.notifications where channel = 'whatsapp'), 'order_paid queued', 'queued as the paid update');
select ok((select row(title, body, data)::text !~ '233241234567' from public.notifications where channel = 'whatsapp'),
  'the queue holds no phone number');
select is((select count(*) from public.notifications where channel = 'push' and data ->> 'number' = 'W-2'), 1::bigint, 'the push message still goes');

select pg_temp.new_order('W-3', false);
update public.orders set status = 'paid' where number = 'W-3';
select is(pg_temp.whatsapps('W-3'), 0::bigint, 'no WhatsApp message without consent');
select is((select count(*) from public.notifications where channel = 'push' and data ->> 'number' = 'W-3'), 1::bigint, 'push does not need the WhatsApp consent');

update public.orders set status = 'packing' where number = 'W-2';
update public.orders set status = 'ready_for_dispatch' where number = 'W-2';
update public.orders set status = 'out_for_delivery' where number = 'W-2';
select is(pg_temp.whatsapps('W-2'), 1::bigint, 'an update without a template is not queued');

-- Customers: one inbox entry per update, no way to change consent afterwards, no summary
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated","aal":"aal1"}', true);
select is((select count(*) from public.notifications where channel <> 'push'), 0::bigint, 'the inbox does not repeat WhatsApp messages');
select is((select count(*) from public.notifications where data ->> 'number' = 'W-2'), 2::bigint, 'the inbox still shows both updates');
select throws_ok($$update public.orders set whatsapp_opt_in = true where number = 'W-3'$$, '42501', null, 'customers cannot change the consent on an order');
select is_empty($$select 1 from public.site_settings where key = 'whatsapp_updates'$$, 'customers cannot read the WhatsApp account details');
select throws_ok($$select * from public.whatsapp_delivery_summary()$$, '42501', null, 'customers cannot read the summary');

-- Staff
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ce","role":"authenticated","aal":"aal2"}', true);
select throws_ok($$select * from public.whatsapp_delivery_summary()$$, '42501', null, 'support staff cannot read the summary');
reset role;
update public.notifications set status = 'failed', error = '132001' where channel = 'whatsapp';
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated","aal":"aal2"}', true);
select results_eq($$select sent, waiting, not_sent, last_error from public.whatsapp_delivery_summary()$$,
  $$values (0, 0, 1, '132001'::text)$$, 'admins see what failed and why');
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
select throws_ok($$select * from public.whatsapp_delivery_summary()$$, '42501', null, 'visitors cannot read the summary');
select results_eq($$select value from public.site_settings where key like 'whatsapp%'$$, $$values ('true'::jsonb)$$,
  'visitors only see whether it is on');
reset role;

-- A deleted account keeps its orders; a later refund must not message them
update auth.users set banned_until = 'infinity' where id = '00000000-0000-0000-0000-00000000000a';
update public.orders set status = 'delivered' where number = 'W-2';
update public.orders set status = 'refunded' where number = 'W-2';
select is((select count(*) from public.notifications where channel = 'whatsapp' and kind = 'order_refunded'), 0::bigint,
  'a deleted customer is never messaged');

select * from finish();
rollback;

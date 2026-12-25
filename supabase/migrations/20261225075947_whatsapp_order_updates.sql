-- WhatsApp order updates (AD-26). The customer opts in per order at checkout; Admins switch it on and name
-- the approved templates in the console (site_settings); the notify Edge Function sends them.
alter type public.notification_channel add value if not exists 'whatsapp';

alter table public.orders add column whatsapp_opt_in boolean not null default false;
comment on column public.orders.whatsapp_opt_in is
  'The customer ticked "updates on WhatsApp" at checkout. Sent to shipping_address.recipient_phone.';

-- Push rows are the in-app inbox; other channels carry the same news, so they would show it twice.
drop policy notifications_own_read on public.notifications;
create policy notifications_own_read on public.notifications for select to authenticated
  using (user_id = auth.uid() and channel = 'push');

create or replace function public.notify_order_status() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  msg record;
begin
  select * into msg from (values
    ('paid'::public.order_status, 'order_paid', 'Payment received', 'We have your payment for ' || new.number || '. We''re getting it ready.'),
    ('out_for_delivery', 'order_out_for_delivery', 'Your order is on the way', new.number || ' is out for delivery. Tap to track it.'),
    ('delivered', 'order_delivered', 'Delivered', new.number || ' was delivered. Enjoy the ride!'),
    ('refunded', 'order_refunded', 'Refund sent', 'We refunded ' || new.number || '. It can take a few days to reach you.')
  ) as m (status, kind, title, body)
  where m.status = new.status;
  if found then
    insert into public.notifications (user_id, channel, kind, title, body, data)
    values (new.user_id, 'push', msg.kind, msg.title, msg.body, jsonb_build_object('order_id', new.id, 'number', new.number));

    if new.whatsapp_opt_in
      and exists (select 1 from public.site_settings where key = 'whatsapp_updates_enabled' and value = 'true'::jsonb)
      and exists (select 1 from public.site_settings where key = 'whatsapp_updates' and value -> 'templates' ? msg.kind)
      -- Deleted accounts keep their orders (erase_customer_data bans the user); never message them.
      and not exists (select 1 from auth.users where id = new.user_id and banned_until > now())
    then
      insert into public.notifications (user_id, channel, kind, title, body, data)
      values (new.user_id, 'whatsapp', msg.kind, msg.title, msg.body, jsonb_build_object('order_id', new.id, 'number', new.number));
    end if;
  end if;
  return null;
end;
$$;

-- For the console: how the last 7 days went, without exposing whose messages they were.
create function public.whatsapp_delivery_summary()
returns table (sent integer, waiting integer, not_sent integer, last_error text)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.can('admin') then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return query
    select (count(*) filter (where n.status = 'sent'))::integer,
           (count(*) filter (where n.status = 'queued'))::integer,
           (count(*) filter (where n.status in ('failed', 'skipped')))::integer,
           (array_agg(n.error order by n.updated_at desc) filter (where n.error is not null and n.status <> 'sent'))[1]
    from public.notifications n
    where n.channel = 'whatsapp' and n.created_at > now() - interval '7 days';
end;
$$;
revoke execute on function public.whatsapp_delivery_summary() from public, anon;
grant execute on function public.whatsapp_delivery_summary() to authenticated;

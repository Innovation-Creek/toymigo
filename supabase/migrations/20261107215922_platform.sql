-- Platform: webhook idempotency, notifications (outbound queue + in-app inbox), audit log,
-- storage buckets and scheduled jobs.

create type public.notification_channel as enum ('push', 'sms', 'email');
create type public.notification_status as enum ('queued', 'sent', 'failed', 'skipped');

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('paystack', 'yango')),
  event_id text not null,
  payload jsonb not null,
  processed_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, event_id)
);

-- One row per message. Push rows double as the in-app Notifications inbox (read_at).
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  channel public.notification_channel not null default 'push',
  kind text not null check (kind ~ '^[a-z_]+$'),
  title text not null check (char_length(title) <= 120),
  body text not null check (char_length(body) <= 500),
  data jsonb not null default '{}'::jsonb,
  status public.notification_status not null default 'queued',
  attempts smallint not null default 0,
  error text,
  sent_at timestamptz,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index notifications_user_id_idx on public.notifications (user_id, created_at desc);
create index notifications_queue_idx on public.notifications (status, created_at) where status = 'queued';

create table public.audit_log (
  id uuid primary key default gen_random_uuid(),
  table_name text not null,
  row_id uuid,
  operation text not null check (operation in ('INSERT', 'UPDATE', 'DELETE')),
  actor_id uuid,
  changes jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index audit_log_row_idx on public.audit_log (table_name, row_id, created_at desc);

do $$
declare t text;
begin
  foreach t in array array['webhook_events', 'notifications', 'audit_log'] loop
    execute format('create trigger %1$s_set_updated_at before update on public.%1$I
      for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke insert, update, delete on public.%I from anon, authenticated', t);
  end loop;
end;
$$;

create policy notifications_own_read on public.notifications for select to authenticated
  using (user_id = auth.uid());
create policy notifications_own_mark_read on public.notifications for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant update (read_at) on public.notifications to authenticated;

create policy audit_log_admin_read on public.audit_log for select to authenticated using (public.can('admin'));
create policy webhook_events_admin_read on public.webhook_events for select to authenticated using (public.can('admin'));

-- Audit: changed columns as {"col": {"old": .., "new": ..}}, with the acting user.
create function public.audit_change() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  old_row jsonb := case when tg_op <> 'INSERT' then to_jsonb(old) end;
  new_row jsonb := case when tg_op <> 'DELETE' then to_jsonb(new) end;
  diff jsonb;
begin
  select coalesce(jsonb_object_agg(k, jsonb_build_object('old', old_row -> k, 'new', new_row -> k)), '{}'::jsonb)
  into diff
  from (select jsonb_object_keys(coalesce(new_row, old_row)) as k) keys
  where k not in ('updated_at', 'created_at', 'search')
    and (old_row -> k) is distinct from (new_row -> k);
  if tg_op = 'UPDATE' and diff = '{}'::jsonb then
    return null;
  end if;
  insert into public.audit_log (table_name, row_id, operation, actor_id, changes)
  values (tg_table_name, (coalesce(new_row, old_row) ->> 'id')::uuid, tg_op, auth.uid(), diff);
  return null;
end;
$$;
revoke execute on function public.audit_change() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['products', 'product_variants', 'inventory_movements', 'categories', 'collections',
    'banners', 'pages', 'home_sections', 'announcements', 'site_settings', 'orders', 'refunds', 'deliveries',
    'carriers', 'carrier_rates', 'delivery_zones', 'promotions', 'staff_roles', 'reviews']
  loop
    execute format('create trigger %1$s_audit after insert or update or delete on public.%1$I
      for each row execute function public.audit_change()', t);
  end loop;
end;
$$;

-- Order updates the customer should hear about. The notify Edge Function sends queued rows.
create function public.notify_order_status() returns trigger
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
  end if;
  return null;
end;
$$;
revoke execute on function public.notify_order_status() from public, anon, authenticated;
create trigger orders_notify after update of status on public.orders
  for each row when (new.status is distinct from old.status)
  execute function public.notify_order_status();

-- Storage: public read for catalogue and CMS images; writes by role + MFA.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('product-media', 'product-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png']),
  ('content-media', 'content-media', true, 5242880, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy product_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'product-media' and public.can('catalogue_manager'));
create policy product_media_change on storage.objects for update to authenticated
  using (bucket_id = 'product-media' and public.can('catalogue_manager'));
create policy product_media_remove on storage.objects for delete to authenticated
  using (bucket_id = 'product-media' and public.can('catalogue_manager'));
create policy content_media_write on storage.objects for insert to authenticated
  with check (bucket_id = 'content-media' and public.can('content_editor'));
create policy content_media_change on storage.objects for update to authenticated
  using (bucket_id = 'content-media' and public.can('content_editor'));
create policy content_media_remove on storage.objects for delete to authenticated
  using (bucket_id = 'content-media' and public.can('content_editor'));

-- Scheduled jobs (guarded so environments without pg_cron still reset cleanly).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('publish-scheduled-content', '* * * * *', 'select public.publish_scheduled_content()');
    perform cron.schedule('release-expired-reservations', '*/5 * * * *', 'select public.release_expired_reservations()');
  end if;
end;
$$;

-- Commerce: addresses, carts, promotions, orders, payments, refunds, carriers, zones,
-- rates, deliveries and inventory movements, plus the SQL functions that change money,
-- stock and order status. Clients never write orders, payments, deliveries or stock.

create type public.payment_status as enum ('initialized', 'success', 'failed', 'abandoned', 'reversed');
create type public.refund_status as enum ('requested', 'approved', 'rejected', 'processing', 'processed', 'failed');
create type public.delivery_status as enum (
  'pending', 'awaiting_booking', 'booked', 'picked_up', 'in_transit', 'delivered', 'failed', 'cancelled', 'returned'
);
create type public.booking_mode as enum ('api', 'staff');
create type public.promo_kind as enum ('percent', 'fixed');
create type public.inventory_reason as enum ('restock', 'correction', 'return', 'reserve', 'release', 'sale');

-- Carriers ------------------------------------------------------------------

create table public.carriers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code in ('yango', 'speedaf', 'ghana_post_ems')),
  name text not null,
  booking_mode public.booking_mode not null,
  tracking_url_template text check (tracking_url_template ~ '^https://'),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.delivery_zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  polygon jsonb not null check (polygon ->> 'type' = 'Polygon' and jsonb_typeof(polygon -> 'coordinates') = 'array'),
  carrier_code text not null references public.carriers (code),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.carrier_rates (
  id uuid primary key default gen_random_uuid(),
  carrier_code text not null references public.carriers (code),
  region text not null,
  min_weight_g integer not null default 0 check (min_weight_g >= 0),
  max_weight_g integer not null check (max_weight_g > 0),
  max_longest_side_cm integer check (max_longest_side_cm > 0),
  fee_pesewas bigint not null check (fee_pesewas >= 0),
  est_days_min smallint not null check (est_days_min >= 0),
  est_days_max smallint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (max_weight_g > min_weight_g),
  check (est_days_max >= est_days_min),
  unique (carrier_code, region, min_weight_g)
);

-- Customer-owned ------------------------------------------------------------

create table public.addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  label text check (char_length(label) <= 40),
  recipient_name text not null check (char_length(recipient_name) between 1 and 120),
  recipient_phone text not null check (recipient_phone ~ '^\+[1-9][0-9]{7,14}$'),
  line1 text not null check (char_length(line1) between 1 and 200),
  landmark text check (char_length(landmark) <= 200),
  city text not null check (char_length(city) between 1 and 80),
  region text not null check (region in ('Ahafo', 'Ashanti', 'Bono', 'Bono East', 'Central', 'Eastern',
    'Greater Accra', 'North East', 'Northern', 'Oti', 'Savannah', 'Upper East', 'Upper West', 'Volta',
    'Western', 'Western North')),
  ghanapost_gps text check (ghanapost_gps ~ '^[A-Z]{2}-?[0-9]{3,4}-?[0-9]{3,4}$'),
  lat numeric(9, 6) check (lat between -90 and 90),
  lng numeric(9, 6) check (lng between -180 and 180),
  is_default boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((lat is null) = (lng is null))
);
create index addresses_user_id_idx on public.addresses (user_id);

create table public.carts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cart_items (
  id uuid primary key default gen_random_uuid(),
  cart_id uuid not null references public.carts (id) on delete cascade,
  variant_id uuid not null references public.product_variants (id) on delete cascade,
  quantity integer not null check (quantity between 1 and 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (cart_id, variant_id)
);
create index cart_items_variant_id_idx on public.cart_items (variant_id);

-- Promotions, orders, payments ----------------------------------------------

create table public.promotions (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9]{3,20}$'),
  kind public.promo_kind not null,
  value bigint not null check (value > 0),
  min_subtotal_pesewas bigint not null default 0 check (min_subtotal_pesewas >= 0),
  max_uses integer check (max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (kind <> 'percent' or value <= 100)
);

create sequence public.order_number_seq start 1001;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number text not null unique,
  user_id uuid not null references auth.users (id) on delete restrict,
  status public.order_status not null default 'pending_payment',
  channel text not null check (channel in ('web', 'mobile')),
  currency char(3) not null default 'GHS' check (currency = 'GHS'),
  subtotal_pesewas bigint not null check (subtotal_pesewas >= 0),
  discount_pesewas bigint not null default 0 check (discount_pesewas >= 0),
  delivery_fee_pesewas bigint not null check (delivery_fee_pesewas >= 0),
  total_pesewas bigint not null check (total_pesewas >= 0),
  promotion_id uuid references public.promotions (id),
  carrier_code text not null references public.carriers (code),
  shipping_address jsonb not null,
  reservation_expires_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (discount_pesewas <= subtotal_pesewas),
  check (total_pesewas = subtotal_pesewas - discount_pesewas + delivery_fee_pesewas)
);
create index orders_user_id_idx on public.orders (user_id, created_at desc);
create index orders_status_idx on public.orders (status);
create index orders_promotion_id_idx on public.orders (promotion_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  product_id uuid not null references public.products (id),
  variant_id uuid not null references public.product_variants (id),
  product_name text not null,
  sku text not null,
  colour text,
  unit_price_pesewas bigint not null check (unit_price_pesewas >= 0),
  quantity integer not null check (quantity > 0),
  line_total_pesewas bigint not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (line_total_pesewas = unit_price_pesewas * quantity)
);
create index order_items_order_id_idx on public.order_items (order_id);
create index order_items_product_id_idx on public.order_items (product_id);
create index order_items_variant_id_idx on public.order_items (variant_id);

create table public.order_events (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  from_status public.order_status,
  to_status public.order_status not null,
  actor_id uuid references auth.users (id) on delete set null,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index order_events_order_id_idx on public.order_events (order_id, created_at);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  reference text not null unique,
  amount_pesewas bigint not null check (amount_pesewas >= 0),
  currency char(3) not null default 'GHS' check (currency = 'GHS'),
  status public.payment_status not null default 'initialized',
  channel text,
  authorization_url text,
  raw jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_order_id_idx on public.payments (order_id);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete restrict,
  payment_id uuid references public.payments (id),
  amount_pesewas bigint not null check (amount_pesewas > 0),
  reason text check (char_length(reason) <= 500),
  status public.refund_status not null default 'requested',
  requested_by uuid references auth.users (id),
  approved_by uuid references auth.users (id),
  provider_refund_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index refunds_order_id_idx on public.refunds (order_id);

-- Deliveries and stock ------------------------------------------------------

create table public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.orders (id) on delete restrict,
  carrier_code text not null references public.carriers (code),
  status public.delivery_status not null default 'pending',
  external_id text,
  waybill_number text,
  tracking_url text,
  quote_pesewas bigint check (quote_pesewas >= 0),
  actual_cost_pesewas bigint check (actual_cost_pesewas >= 0),
  courier_name text,
  courier_phone text,
  vehicle text,
  eta timestamptz,
  booked_by uuid references auth.users (id),
  booked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index deliveries_status_idx on public.deliveries (carrier_code, status);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants (id) on delete restrict,
  order_id uuid references public.orders (id) on delete restrict,
  reason public.inventory_reason not null,
  quantity integer not null,
  note text check (char_length(note) <= 500),
  created_by uuid references auth.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (case when reason = 'correction' then quantity <> 0 else quantity > 0 end)
);
create index inventory_movements_variant_id_idx on public.inventory_movements (variant_id, created_at desc);
create index inventory_movements_order_id_idx on public.inventory_movements (order_id);

-- The only code that touches stock columns. Variant check constraints stop negatives.
create function public.apply_inventory_movement() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.product_variants set
    stock_on_hand = stock_on_hand + case new.reason
      when 'sale' then -new.quantity
      when 'reserve' then 0
      when 'release' then 0
      else new.quantity end,
    stock_reserved = stock_reserved + case new.reason
      when 'reserve' then new.quantity
      when 'release' then -new.quantity
      when 'sale' then -new.quantity
      else 0 end
  where id = new.variant_id;
  return new;
end;
$$;
revoke execute on function public.apply_inventory_movement() from public, anon, authenticated;
create trigger inventory_movements_apply before insert on public.inventory_movements
  for each row execute function public.apply_inventory_movement();

-- Order state machine (docs/data-model.md; mirrored in packages/core/src/order-status.ts)

create function public.order_transition_allowed(from_status public.order_status, to_status public.order_status)
returns boolean
language sql immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('pending_payment', 'paid'), ('pending_payment', 'payment_failed'), ('pending_payment', 'cancelled'),
    ('pending_payment', 'on_hold'),
    ('payment_failed', 'paid'), ('payment_failed', 'on_hold'),
    ('on_hold', 'paid'), ('on_hold', 'cancelled'), ('on_hold', 'refunded'),
    ('paid', 'packing'), ('paid', 'cancelled'), ('paid', 'refunded'),
    ('packing', 'ready_for_dispatch'), ('packing', 'cancelled'),
    ('ready_for_dispatch', 'out_for_delivery'), ('ready_for_dispatch', 'packing'),
    ('out_for_delivery', 'delivered'), ('out_for_delivery', 'delivery_failed'),
    ('delivery_failed', 'ready_for_dispatch'), ('delivery_failed', 'refunded'), ('delivery_failed', 'cancelled'),
    ('delivered', 'refunded'), ('cancelled', 'refunded')
  );
$$;

-- Transitions staff may make by hand from the console. Paid, on_hold and refunded are
-- reached only through SQL functions called by Edge Functions.
create function public.order_transition_manual(from_status public.order_status, to_status public.order_status)
returns boolean
language sql immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('paid', 'packing'), ('packing', 'ready_for_dispatch'), ('ready_for_dispatch', 'packing'),
    ('ready_for_dispatch', 'out_for_delivery'), ('out_for_delivery', 'delivered'),
    ('out_for_delivery', 'delivery_failed'), ('delivery_failed', 'ready_for_dispatch'),
    ('pending_payment', 'cancelled'), ('paid', 'cancelled'), ('packing', 'cancelled'),
    ('on_hold', 'cancelled'), ('delivery_failed', 'cancelled')
  );
$$;

create function public.guard_order_status() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending_payment' then
      raise exception 'orders start as pending_payment';
    end if;
  elsif new.status is distinct from old.status then
    if not public.order_transition_allowed(old.status, new.status) then
      raise exception 'illegal order transition % -> %', old.status, new.status;
    end if;
    if current_user in ('anon', 'authenticated') and not public.order_transition_manual(old.status, new.status) then
      raise exception 'order transition % -> % is system-only', old.status, new.status;
    end if;
  end if;
  return new;
end;
$$;
create trigger orders_guard_status before insert or update of status on public.orders
  for each row execute function public.guard_order_status();

create function public.log_order_event() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.order_events (order_id, from_status, to_status, actor_id)
    values (new.id, case when tg_op = 'UPDATE' then old.status end, new.status, auth.uid());
  end if;
  return new;
end;
$$;
revoke execute on function public.log_order_event() from public, anon, authenticated;
create trigger orders_log_event after insert or update of status on public.orders
  for each row execute function public.log_order_event();

-- Delivery progress moves the order along.
create function public.sync_order_from_delivery() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare current_status public.order_status;
begin
  if new.status is not distinct from old.status then return new; end if;
  select status into current_status from public.orders where id = new.order_id for update;
  if new.status in ('picked_up', 'in_transit') and current_status = 'ready_for_dispatch' then
    update public.orders set status = 'out_for_delivery' where id = new.order_id;
  elsif new.status = 'delivered' and current_status = 'out_for_delivery' then
    update public.orders set status = 'delivered' where id = new.order_id;
  elsif new.status = 'failed' and current_status = 'out_for_delivery' then
    update public.orders set status = 'delivery_failed' where id = new.order_id;
  end if;
  return new;
end;
$$;
revoke execute on function public.sync_order_from_delivery() from public, anon, authenticated;
create trigger deliveries_sync_order after update of status on public.deliveries
  for each row execute function public.sync_order_from_delivery();

-- updated_at + RLS on every table
do $$
declare t text;
begin
  foreach t in array array['carriers', 'delivery_zones', 'carrier_rates', 'addresses', 'carts', 'cart_items',
    'promotions', 'orders', 'order_items', 'order_events', 'payments', 'refunds', 'deliveries', 'inventory_movements']
  loop
    execute format('create trigger %1$s_set_updated_at before update on public.%1$I
      for each row execute function public.set_updated_at()', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke insert, update, delete on public.%I from anon', t);
  end loop;
end;
$$;

-- SQL functions (service role unless noted) -----------------------------------

-- Prices the cart from the database, reserves stock and creates the order.
-- p_items: [{"variant_id": uuid, "quantity": int}]. Delivery fee comes from the
-- delivery-options quote computed server-side by the calling Edge Function.
create function public.create_order(
  p_user_id uuid, p_items jsonb, p_address_id uuid, p_carrier_code text,
  p_delivery_fee_pesewas bigint, p_promo_code text, p_channel text
) returns public.orders
language plpgsql security definer
set search_path = ''
as $$
declare
  addr public.addresses;
  promo public.promotions;
  new_order public.orders;
  line record;
  subtotal bigint := 0;
  discount bigint := 0;
begin
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 20 then
    raise exception 'invalid_items';
  end if;
  if p_delivery_fee_pesewas is null or p_delivery_fee_pesewas < 0 then
    raise exception 'invalid_delivery_fee';
  end if;

  select * into addr from public.addresses
  where id = p_address_id and user_id = p_user_id and archived_at is null;
  if not found then raise exception 'address_not_found'; end if;

  if not exists (select 1 from public.carriers where code = p_carrier_code and is_active) then
    raise exception 'invalid_carrier';
  end if;

  create temp table if not exists _order_lines (
    variant_id uuid, product_id uuid, product_name text, sku text, colour text,
    unit_price bigint, quantity integer
  ) on commit drop;
  truncate _order_lines;

  -- Lock variants in id order so concurrent checkouts can't deadlock or oversell.
  for line in
    select i.variant_id, sum(i.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as i (variant_id uuid, quantity integer)
    group by i.variant_id
    order by i.variant_id
  loop
    if line.variant_id is null or line.quantity is null or line.quantity not between 1 and 10 then
      raise exception 'invalid_items';
    end if;
    insert into _order_lines
    select v.id, p.id, p.name, v.sku, v.colour, v.price_pesewas, line.quantity
    from public.product_variants v
    join public.products p on p.id = v.product_id
    where v.id = line.variant_id and v.archived_at is null
      and p.status = 'published' and p.archived_at is null
      and v.stock_on_hand - v.stock_reserved >= line.quantity;
    if not found then
      if exists (select 1 from public.product_variants where id = line.variant_id) then
        perform 1 from public.product_variants where id = line.variant_id for update;
        raise exception 'insufficient_stock' using detail = line.variant_id::text;
      end if;
      raise exception 'variant_unavailable' using detail = line.variant_id::text;
    end if;
    perform 1 from public.product_variants where id = line.variant_id for update;
    -- Re-check after the lock in case another checkout won the race.
    if not exists (select 1 from public.product_variants
                   where id = line.variant_id and stock_on_hand - stock_reserved >= line.quantity) then
      raise exception 'insufficient_stock' using detail = line.variant_id::text;
    end if;
  end loop;

  select sum(unit_price * quantity) into subtotal from _order_lines;

  if p_promo_code is not null then
    select * into promo from public.promotions
    where code = upper(p_promo_code) and is_active
      and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
      and (max_uses is null or uses_count < max_uses)
      and min_subtotal_pesewas <= subtotal;
    if not found then raise exception 'invalid_promo'; end if;
    discount := case promo.kind when 'percent' then subtotal * promo.value / 100 else least(promo.value, subtotal) end;
  end if;

  insert into public.orders (number, user_id, channel, subtotal_pesewas, discount_pesewas, delivery_fee_pesewas,
    total_pesewas, promotion_id, carrier_code, shipping_address, reservation_expires_at)
  values (
    'TM-' || nextval('public.order_number_seq'), p_user_id, p_channel, subtotal, discount, p_delivery_fee_pesewas,
    subtotal - discount + p_delivery_fee_pesewas, promo.id, p_carrier_code,
    jsonb_build_object('recipient_name', addr.recipient_name, 'recipient_phone', addr.recipient_phone,
      'line1', addr.line1, 'landmark', addr.landmark, 'city', addr.city, 'region', addr.region,
      'ghanapost_gps', addr.ghanapost_gps, 'lat', addr.lat, 'lng', addr.lng),
    now() + interval '30 minutes')
  returning * into new_order;

  insert into public.order_items (order_id, product_id, variant_id, product_name, sku, colour,
    unit_price_pesewas, quantity, line_total_pesewas)
  select new_order.id, product_id, variant_id, product_name, sku, colour, unit_price, quantity, unit_price * quantity
  from _order_lines;

  insert into public.inventory_movements (variant_id, order_id, reason, quantity)
  select variant_id, new_order.id, 'reserve', quantity from _order_lines order by variant_id;

  return new_order;
end;
$$;

-- Called only after a verified Paystack transaction. Returns 'paid', 'already_paid',
-- 'on_hold' (amount mismatch or stock gone) or 'needs_refund' (order was cancelled).
create function public.mark_order_paid(
  p_order_id uuid, p_reference text, p_amount_pesewas bigint, p_currency text, p_channel text, p_raw jsonb
) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  item record;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;

  insert into public.payments (order_id, reference, amount_pesewas, currency, status, channel, raw)
  values (o.id, p_reference, p_amount_pesewas, coalesce(p_currency, 'GHS'), 'success', p_channel, p_raw)
  on conflict (reference) do update
    set status = 'success', amount_pesewas = excluded.amount_pesewas, channel = excluded.channel, raw = excluded.raw;

  if o.status in ('paid', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivered', 'delivery_failed', 'refunded') then
    return 'already_paid';
  end if;
  if o.status = 'cancelled' then
    return 'needs_refund';
  end if;
  if p_amount_pesewas <> o.total_pesewas or p_currency is distinct from 'GHS' then
    if o.status <> 'on_hold' then update public.orders set status = 'on_hold' where id = o.id; end if;
    return 'on_hold';
  end if;
  if o.status = 'on_hold' then
    return 'on_hold'; -- staff resolve held orders
  end if;

  if o.status = 'payment_failed' then
    -- Reservation was released; take the stock again if it is still there.
    for item in select variant_id, quantity from public.order_items where order_id = o.id order by variant_id loop
      perform 1 from public.product_variants where id = item.variant_id for update;
      if not exists (select 1 from public.product_variants
                     where id = item.variant_id and stock_on_hand - stock_reserved >= item.quantity) then
        update public.orders set status = 'on_hold' where id = o.id;
        return 'on_hold';
      end if;
    end loop;
    insert into public.inventory_movements (variant_id, order_id, reason, quantity)
    select variant_id, o.id, 'reserve', quantity from public.order_items where order_id = o.id order by variant_id;
  end if;

  insert into public.inventory_movements (variant_id, order_id, reason, quantity)
  select variant_id, o.id, 'sale', quantity from public.order_items where order_id = o.id order by variant_id;

  update public.orders set status = 'paid', paid_at = now(), reservation_expires_at = null where id = o.id;
  if o.promotion_id is not null then
    update public.promotions set uses_count = uses_count + 1 where id = o.promotion_id;
  end if;

  insert into public.deliveries (order_id, carrier_code, status, quote_pesewas)
  select o.id, c.code, case c.booking_mode when 'api' then 'pending' else 'awaiting_booking' end::public.delivery_status,
    o.delivery_fee_pesewas
  from public.carriers c where c.code = o.carrier_code;

  return 'paid';
end;
$$;

-- pg_cron via payments-reconcile: give back stock held by unpaid orders.
create function public.release_expired_reservations() returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  o record;
  released integer := 0;
begin
  for o in
    select id from public.orders
    where status = 'pending_payment' and reservation_expires_at < now()
    order by created_at
    for update skip locked
  loop
    insert into public.inventory_movements (variant_id, order_id, reason, quantity)
    select variant_id, o.id, 'release', quantity from public.order_items where order_id = o.id order by variant_id;
    update public.orders set status = 'payment_failed', reservation_expires_at = null where id = o.id;
    released := released + 1;
  end loop;
  return released;
end;
$$;

-- Catalogue managers (console): restock and corrections.
create function public.adjust_stock(p_variant_id uuid, p_quantity integer, p_reason text, p_note text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.can('catalogue_manager') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_reason not in ('restock', 'correction', 'return') then
    raise exception 'invalid_reason';
  end if;
  insert into public.inventory_movements (variant_id, reason, quantity, note, created_by)
  values (p_variant_id, p_reason::public.inventory_reason, p_quantity, p_note, auth.uid());
end;
$$;

-- Fulfilment (console): Speedaf/EMS handed over; record the waybill and real cost.
create function public.record_waybill(p_delivery_id uuid, p_waybill text, p_actual_cost_pesewas bigint)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare d public.deliveries;
begin
  if not public.can('fulfilment') then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_waybill !~ '^[A-Za-z0-9-]{4,40}$' or p_actual_cost_pesewas < 0 then
    raise exception 'invalid_waybill';
  end if;
  select * into d from public.deliveries where id = p_delivery_id for update;
  if not found or d.status <> 'awaiting_booking' then
    raise exception 'delivery_not_awaiting_booking';
  end if;
  update public.deliveries set
    status = 'booked', waybill_number = p_waybill, actual_cost_pesewas = p_actual_cost_pesewas,
    tracking_url = (select replace(tracking_url_template, '{tracking}', p_waybill) from public.carriers where code = d.carrier_code),
    booked_by = auth.uid(), booked_at = now()
  where id = d.id;
end;
$$;

revoke execute on function public.create_order(uuid, jsonb, uuid, text, bigint, text, text),
  public.mark_order_paid(uuid, text, bigint, text, text, jsonb),
  public.release_expired_reservations()
  from public, anon, authenticated;
revoke execute on function public.adjust_stock(uuid, integer, text, text),
  public.record_waybill(uuid, text, bigint) from public, anon;
grant execute on function public.adjust_stock(uuid, integer, text, text),
  public.record_waybill(uuid, text, bigint) to authenticated;

-- Policies ------------------------------------------------------------------

create policy carriers_read on public.carriers for select using (is_active or public.can('admin'));
create policy delivery_zones_read on public.delivery_zones for select using (is_active or public.can('admin'));
create policy carrier_rates_read on public.carrier_rates for select using (true);
create policy promotions_admin_read on public.promotions for select to authenticated using (public.can('admin'));

do $$
declare t text;
begin
  foreach t in array array['carriers', 'delivery_zones', 'carrier_rates', 'promotions'] loop
    execute format('create policy %1$s_insert_admin on public.%1$I for insert to authenticated
      with check (public.can(''admin''))', t);
    execute format('create policy %1$s_update_admin on public.%1$I for update to authenticated
      using (public.can(''admin'')) with check (public.can(''admin''))', t);
    execute format('create policy %1$s_delete_admin on public.%1$I for delete to authenticated
      using (public.can(''admin''))', t);
  end loop;
end;
$$;

create policy addresses_own on public.addresses for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy addresses_support_read on public.addresses for select to authenticated using (public.can('support'));

create policy carts_own on public.carts for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy cart_items_own on public.cart_items for all to authenticated
  using (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()))
  with check (exists (select 1 from public.carts c where c.id = cart_id and c.user_id = auth.uid()));

create policy orders_read on public.orders for select to authenticated
  using (user_id = auth.uid() or public.can('support') or public.can('fulfilment'));
create policy orders_update_fulfilment on public.orders for update to authenticated
  using (public.can('fulfilment')) with check (public.can('fulfilment'));
revoke insert, update, delete on public.orders from authenticated;
grant update (status) on public.orders to authenticated;

-- Child rows follow their order's visibility (the subquery runs under orders RLS).
create policy order_items_read on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy order_events_read on public.order_events for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy payments_read on public.payments for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy deliveries_read on public.deliveries for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy refunds_read on public.refunds for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy refunds_request_support on public.refunds for insert to authenticated
  with check (public.can('support') and requested_by = auth.uid() and status = 'requested');
create policy refunds_decide_admin on public.refunds for update to authenticated
  using (public.can('admin')) with check (public.can('admin'));
create policy inventory_movements_read on public.inventory_movements for select to authenticated
  using (public.can('catalogue_manager') or public.can('fulfilment'));

revoke insert, update, delete on public.order_items, public.order_events, public.payments,
  public.deliveries, public.inventory_movements from authenticated;
-- Raw Paystack payloads hold customer data; apps see only the summary columns.
revoke select on public.payments from anon, authenticated;
grant select (id, order_id, reference, amount_pesewas, currency, status, channel, created_at)
  on public.payments to authenticated;
revoke insert, update on public.refunds from authenticated;
grant insert (order_id, payment_id, amount_pesewas, reason, requested_by) on public.refunds to authenticated;
grant update (status, approved_by) on public.refunds to authenticated;

-- Reviews: verified buyers only (completes the catalogue rule).
create policy reviews_insert_verified_buyer on public.reviews for insert to authenticated
  with check (
    user_id = auth.uid() and status = 'pending'
    and exists (
      select 1 from public.order_items oi join public.orders o on o.id = oi.order_id
      where o.user_id = auth.uid() and oi.product_id = reviews.product_id
        and o.status in ('paid', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivered')
    )
  );
revoke insert on public.reviews from authenticated;
grant insert (product_id, user_id, rating, body) on public.reviews to authenticated;

-- Realtime: order status and delivery progress for the tracking screens.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.orders, public.deliveries;
  end if;
end;
$$;

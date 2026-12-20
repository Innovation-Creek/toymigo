-- AD-23: a personal, single-use thank-you code after each delivered order. Admins set the percent
-- (0 switches it off) and how many months it lasts in site_settings.

alter table public.promotions
  add column user_id uuid references auth.users (id) on delete cascade,
  add column source_order_id uuid unique references public.orders (id) on delete set null;
create index promotions_user_id_idx on public.promotions (user_id) where user_id is not null;

insert into public.site_settings (key, value, is_public) values
  ('thank_you_percent', '5', false), ('thank_you_valid_months', '6', false)
on conflict (key) do nothing;

-- A personal code (user_id set) works only for its owner. Replaces the two-argument version.
drop function public.promo_discount(text, bigint);
drop function public.promo_terms(text, bigint);
create function public.promo_terms(p_code text, p_subtotal_pesewas bigint, p_user_id uuid)
returns table (promotion_id uuid, discount_pesewas bigint)
language sql stable security definer
set search_path = ''
as $$
  select id, case kind when 'percent' then p_subtotal_pesewas * value / 100 else least(value, p_subtotal_pesewas) end
  from public.promotions
  where code = upper(trim(p_code)) and is_active
    and (user_id is null or user_id = p_user_id)
    and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now())
    and (max_uses is null or uses_count < max_uses)
    and min_subtotal_pesewas <= p_subtotal_pesewas;
$$;
revoke execute on function public.promo_terms(text, bigint, uuid) from public, anon, authenticated;

create function public.promo_discount(p_code text, p_subtotal_pesewas bigint) returns bigint
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sign in first' using errcode = '42501';
  end if;
  return (select t.discount_pesewas from public.promo_terms(p_code, p_subtotal_pesewas, auth.uid()) t);
end;
$$;
revoke execute on function public.promo_discount(text, bigint) from public, anon;
grant execute on function public.promo_discount(text, bigint) to authenticated;

-- On delivery: issue the code and tell the customer.
create function public.issue_thank_you_code() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_percent integer;
  v_months integer;
  v_code text;
  v_ends timestamptz;
begin
  select (value #>> '{}')::integer into v_percent from public.site_settings where key = 'thank_you_percent';
  select (value #>> '{}')::integer into v_months from public.site_settings where key = 'thank_you_valid_months';
  if coalesce(v_percent, 0) <= 0 or coalesce(v_months, 0) <= 0 then
    return null;
  end if;
  v_code := 'THANKS' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  v_ends := now() + make_interval(months => v_months);
  -- shortcut: a clash on the random code (1 in 4 billion) skips the code rather than failing the delivery.
  insert into public.promotions (code, kind, value, max_uses, ends_at, user_id, source_order_id)
  values (v_code, 'percent', least(v_percent, 100), 1, v_ends, new.user_id, new.id)
  on conflict do nothing;
  if found then
    insert into public.notifications (user_id, channel, kind, title, body, data)
    values (new.user_id, 'push', 'thank_you_code', 'A thank-you from ToyMigo',
      'Use ' || v_code || ' for ' || least(v_percent, 100) || '% off your next order, until '
        || to_char(v_ends at time zone 'Africa/Accra', 'FMDD Mon YYYY') || '.',
      jsonb_build_object('code', v_code));
  end if;
  return null;
end;
$$;
revoke execute on function public.issue_thank_you_code() from public, anon, authenticated;
create trigger orders_thank_you_code after update of status on public.orders
  for each row when (new.status = 'delivered' and old.status is distinct from 'delivered')
  execute function public.issue_thank_you_code();

-- create_order passes the buyer so personal codes work only for them; otherwise unchanged.
create or replace function public.create_order(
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
    select * into promo from public.promotions p where p.id = (select t.promotion_id from public.promo_terms(p_promo_code, subtotal, p_user_id) t);
    if not found then raise exception 'invalid_promo'; end if;
    discount := (select t.discount_pesewas from public.promo_terms(p_promo_code, subtotal, p_user_id) t);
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

-- Offline payments (AD-27): MoMo or bank transfer before sending, or MoMo at the door in the Accra zone.
-- Settings live in site_settings.offline_payments; only an Admin with MFA records that the money arrived.
alter table public.orders add column payment_method text not null default 'paystack'
  check (payment_method in ('paystack', 'transfer', 'on_delivery'));
alter table public.payments add column confirmed_by uuid references auth.users (id);
comment on column public.payments.confirmed_by is 'The Admin who confirmed an offline payment; null for Paystack.';
-- payments is readable column by column (commerce migration); the console shows who confirmed.
grant select (confirmed_by) on public.payments to authenticated;
create index payments_confirmed_by_idx on public.payments (confirmed_by) where confirmed_by is not null;

-- Pay on delivery is packed before it is paid. Only create_offline_order() takes this step: it isn't in
-- order_transition_manual(), and guard_order_status() refuses it for every other payment method.
create or replace function public.order_transition_allowed(from_status public.order_status, to_status public.order_status)
returns boolean
language sql immutable
set search_path = ''
as $$
  select (from_status, to_status) in (
    ('pending_payment', 'paid'), ('pending_payment', 'payment_failed'), ('pending_payment', 'cancelled'),
    ('pending_payment', 'on_hold'), ('pending_payment', 'packing'),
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

create or replace function public.guard_order_status() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.status <> 'pending_payment' then
      raise exception 'orders start as pending_payment';
    end if;
  elsif new.status is distinct from old.status then
    if not public.order_transition_allowed(old.status, new.status)
       or (old.status = 'pending_payment' and new.status = 'packing' and new.payment_method <> 'on_delivery') then
      raise exception 'illegal order transition % -> %', old.status, new.status;
    end if;
    if current_user in ('anon', 'authenticated') and not public.order_transition_manual(old.status, new.status) then
      raise exception 'order transition % -> % is system-only', old.status, new.status;
    end if;
  end if;
  return new;
end;
$$;

-- create_order() plus the offline terms, in one transaction: a refusal leaves no order and no held stock.
create function public.create_offline_order(
  p_user_id uuid, p_items jsonb, p_address_id uuid, p_carrier_code text,
  p_delivery_fee_pesewas bigint, p_promo_code text, p_channel text, p_method text
) returns public.orders
language plpgsql security definer
set search_path = ''
as $$
declare
  cfg jsonb;
  o public.orders;
begin
  select value into cfg from public.site_settings where key = 'offline_payments';
  -- Yango is the Accra zone's courier (docs/delivery.md), so it stands for "inside the zone".
  if not coalesce(case p_method
      when 'transfer' then (cfg ->> 'transfer')::boolean
      when 'on_delivery' then (cfg ->> 'onDelivery')::boolean and p_carrier_code = 'yango'
    end, false) then
    raise exception 'method_unavailable';
  end if;

  -- These orders hold stock for hours without any money, so one at a time per customer.
  -- on_hold and refunded mean the money came, though paid_at stays null (same rule as owesOffline() in core).
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 27));
  if exists (select 1 from public.orders where user_id = p_user_id and payment_method <> 'paystack' and paid_at is null
             and status not in ('payment_failed', 'cancelled', 'refunded', 'on_hold')) then
    raise exception 'open_offline_order';
  end if;

  o := public.create_order(p_user_id, p_items, p_address_id, p_carrier_code, p_delivery_fee_pesewas, p_promo_code, p_channel);

  if p_method = 'transfer' then
    update public.orders set payment_method = 'transfer', reservation_expires_at = now() + make_interval(hours => (cfg ->> 'holdHours')::integer)
      where id = o.id returning * into o;
    return o;
  end if;

  if o.total_pesewas > (cfg ->> 'maxOnDeliveryPesewas')::bigint then
    raise exception 'over_delivery_limit';
  end if;
  -- The units stay reserved, not sold, until the money is confirmed, so cancelling a refused order frees them.
  update public.orders set payment_method = 'on_delivery', status = 'packing', reservation_expires_at = null
    where id = o.id returning * into o;
  if o.promotion_id is not null then
    update public.promotions set uses_count = uses_count + 1 where id = o.promotion_id;
  end if;
  insert into public.deliveries (order_id, carrier_code, status, quote_pesewas)
  select o.id, c.code, case c.booking_mode when 'api' then 'pending' else 'awaiting_booking' end::public.delivery_status,
    o.delivery_fee_pesewas
  from public.carriers c where c.code = o.carrier_code;
  return o;
end;
$$;
revoke execute on function public.create_offline_order(uuid, jsonb, uuid, text, bigint, text, text, text) from public, anon, authenticated;
grant execute on function public.create_offline_order(uuid, jsonb, uuid, text, bigint, text, text, text) to service_role;

-- An Admin has seen the money in the MoMo or bank account. The transaction ID is unique, so one
-- receipt can't pay for two orders.
create function public.confirm_offline_payment(p_order_id uuid, p_reference text, p_amount_pesewas bigint) returns text
language plpgsql security definer
set search_path = ''
as $$
declare
  o public.orders;
  v_reference text := 'OFFLINE-' || upper(regexp_replace(coalesce(p_reference, ''), '\s', '', 'g'));
begin
  if not public.can('admin') then
    raise exception 'admins only' using errcode = '42501';
  end if;
  if v_reference !~ '^OFFLINE-[A-Z0-9./-]{3,60}$' then raise exception 'invalid_reference'; end if;

  select * into o from public.orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if o.payment_method = 'paystack' then raise exception 'not_offline'; end if;
  if o.paid_at is not null then raise exception 'already_paid'; end if;
  if o.status not in ('pending_payment', 'payment_failed', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivery_failed', 'delivered') then
    raise exception 'wrong_status';
  end if;
  if p_amount_pesewas is distinct from o.total_pesewas then raise exception 'amount_mismatch'; end if;

  begin
    insert into public.payments (order_id, reference, amount_pesewas, status, channel, confirmed_by)
    values (o.id, v_reference, p_amount_pesewas, 'success', 'offline', auth.uid());
  exception when unique_violation then
    raise exception 'reference_used';
  end;

  if o.payment_method = 'transfer' then
    return public.mark_order_paid(o.id, v_reference, p_amount_pesewas, 'GHS', 'offline', null);
  end if;
  insert into public.inventory_movements (variant_id, order_id, reason, quantity)
  select variant_id, o.id, 'sale', quantity from public.order_items where order_id = o.id order by variant_id;
  update public.orders set paid_at = now() where id = o.id;
  return 'paid';
end;
$$;
revoke execute on function public.confirm_offline_payment(uuid, text, bigint) from public, anon;
grant execute on function public.confirm_offline_payment(uuid, text, bigint) to authenticated;

-- The thank-you code needs a delivered *and paid* order; at the door either can come first.
drop trigger orders_thank_you_code on public.orders;
create trigger orders_thank_you_code after update of status, paid_at on public.orders
  for each row when (new.status = 'delivered' and new.paid_at is not null
    and (old.status is distinct from 'delivered' or old.paid_at is null))
  execute function public.issue_thank_you_code();

-- Paystack can't refund money it never had: an Admin sends it back and records it, straight from approved.
create or replace function public.resolve_refund(p_refund_id uuid, p_processed boolean, p_provider_refund_id text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.can('admin') then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.refunds r
    set status = case when p_processed then 'processed'::public.refund_status else 'failed'::public.refund_status end,
        provider_refund_id = coalesce(nullif(trim(p_provider_refund_id), ''), r.provider_refund_id)
    from public.orders o
    where r.id = p_refund_id and o.id = r.order_id
      and (r.status = 'processing' or (r.status = 'approved' and o.payment_method <> 'paystack'));
  if not found then
    raise exception 'only a refund stuck in processing, or an approved offline one, can be settled by hand';
  end if;
end;
$$;

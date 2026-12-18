-- Refunds: support requests, admins approve above the threshold, refund-process sends them to
-- Paystack. The amount can never exceed what the order's payment still has unrefunded.

create function public.prepare_refund() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_status public.order_status;
  v_customer uuid;
  v_payment_id uuid;
  v_paid bigint;
  v_refunded bigint;
  v_threshold bigint;
begin
  -- Lock the order so two requests cannot both pass the amount check.
  select status, user_id into v_status, v_customer from public.orders where id = new.order_id for update;
  if not found then
    raise exception 'order not found';
  end if;
  if v_status not in ('on_hold', 'paid', 'delivery_failed', 'delivered', 'cancelled') then
    raise exception 'refunds need a paid, on-hold, cancelled, failed or delivered order';
  end if;
  select id, amount_pesewas into v_payment_id, v_paid from public.payments
    where order_id = new.order_id and status = 'success' order by created_at desc limit 1;
  if v_payment_id is null then
    raise exception 'this order has no successful payment';
  end if;
  select coalesce(sum(amount_pesewas), 0) into v_refunded from public.refunds
    where order_id = new.order_id and status not in ('rejected', 'failed');
  if new.amount_pesewas > v_paid - v_refunded then
    raise exception 'refund is more than the % pesewas still refundable', v_paid - v_refunded;
  end if;

  new.payment_id := v_payment_id;
  new.status := 'requested';
  new.approved_by := null;
  new.provider_refund_id := null;
  select (value #>> '{}')::bigint into v_threshold from public.site_settings
    where key = 'refund_approval_threshold_pesewas';
  -- The requester's own approval is enough while the order's refunds stay at or below the
  -- threshold in total (docs/cms.md), so splitting a refund cannot dodge the admin. Staff
  -- refunding their own order always need an admin.
  if v_threshold is not null and v_refunded + new.amount_pesewas <= v_threshold
     and new.requested_by is distinct from v_customer then
    new.status := 'approved';
    new.approved_by := new.requested_by;
  end if;
  return new;
end;
$$;
revoke execute on function public.prepare_refund() from public, anon, authenticated;
-- The trigger sets status (and status is not an insertable column), so the policy no longer pins it.
drop policy refunds_request_support on public.refunds;
create policy refunds_request_support on public.refunds for insert to authenticated
  with check (public.can('support') and requested_by = auth.uid());

create trigger refunds_prepare before insert on public.refunds
  for each row execute function public.prepare_refund();

-- Staff may only decide a requested refund; sending and settling is refund-process's job.
create function public.guard_refund_update() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if old.status <> 'requested' or new.status not in ('approved', 'rejected') then
      raise exception 'only a requested refund can be approved or rejected';
    end if;
    new.approved_by := auth.uid();
  end if;
  return new;
end;
$$;
create trigger refunds_guard_update before update on public.refunds
  for each row execute function public.guard_refund_update();

-- Fully refunded → order becomes refunded (which queues the customer's "Refund sent" notice).
create function public.settle_refund() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_paid bigint;
  v_done bigint;
begin
  select amount_pesewas into v_paid from public.payments where id = new.payment_id;
  select coalesce(sum(amount_pesewas), 0) into v_done from public.refunds
    where order_id = new.order_id and status = 'processed';
  if v_done >= v_paid then
    update public.orders set status = 'refunded'
      where id = new.order_id and status in ('on_hold', 'paid', 'delivery_failed', 'delivered', 'cancelled');
  end if;
  return null;
end;
$$;
revoke execute on function public.settle_refund() from public, anon, authenticated;
create trigger refunds_settle after update of status on public.refunds
  for each row when (new.status = 'processed' and old.status is distinct from 'processed')
  execute function public.settle_refund();

-- Money promised back means the goods stay: no packing or shipping once refunds (not rejected
-- or failed) cover the whole payment. Partial refunds (a scratch, a late delivery) still ship.
create function public.block_shipping_refunded() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if (select coalesce(sum(r.amount_pesewas), 0) from public.refunds r
      where r.order_id = new.id and r.status not in ('rejected', 'failed'))
     >= (select coalesce(max(p.amount_pesewas), 1) from public.payments p where p.order_id = new.id and p.status = 'success') then
    raise exception 'this order is being refunded in full; it cannot be packed or shipped';
  end if;
  return new;
end;
$$;
revoke execute on function public.block_shipping_refunded() from public, anon, authenticated;
create trigger orders_block_shipping_refunded before update of status on public.orders
  for each row when (new.status in ('packing', 'ready_for_dispatch', 'out_for_delivery') and new.status is distinct from old.status)
  execute function public.block_shipping_refunded();

-- When Paystack's answer was lost (timeout, bad response), refund-process leaves the refund in
-- processing. An admin checks the Paystack dashboard and records what happened.
create function public.resolve_refund(p_refund_id uuid, p_processed boolean, p_provider_refund_id text)
returns void
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.can('admin') then
    raise exception 'admins only' using errcode = '42501';
  end if;
  update public.refunds
    set status = case when p_processed then 'processed'::public.refund_status else 'failed'::public.refund_status end,
        provider_refund_id = coalesce(nullif(trim(p_provider_refund_id), ''), provider_refund_id)
    where id = p_refund_id and status = 'processing';
  if not found then
    raise exception 'only a refund stuck in processing can be settled by hand';
  end if;
end;
$$;
revoke execute on function public.resolve_refund(uuid, boolean, text) from public, anon;
grant execute on function public.resolve_refund(uuid, boolean, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron')
     and exists (select 1 from pg_extension where extname = 'pg_net') then
    perform cron.schedule('refund-process', '* * * * *', 'select jobs.call_function(''refund-process'')');
  else
    raise warning 'pg_cron or pg_net is missing: refund-process NOT scheduled (see docs/architecture.md)';
  end if;
end;
$$;

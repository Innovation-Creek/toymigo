-- Cancelling an unpaid or on-hold order (or refunding an on-hold one) left its units reserved for
-- good: release_expired_reservations() only looks at pending_payment. The amount comes from the
-- order's own movements, so paid orders (sold) and expired ones (already released) free nothing.
create function public.release_order_reservation() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.inventory_movements (variant_id, order_id, reason, quantity, created_by)
  select variant_id, new.id, 'release', sum(case reason when 'reserve' then quantity else -quantity end), auth.uid()
  from public.inventory_movements
  where order_id = new.id and reason in ('reserve', 'release', 'sale')
  group by variant_id
  having sum(case reason when 'reserve' then quantity else -quantity end) > 0
  order by variant_id;
  return null;
end;
$$;
revoke execute on function public.release_order_reservation() from public, anon, authenticated;
create trigger orders_release_reservation after update of status on public.orders
  for each row when (new.status in ('cancelled', 'refunded') and new.status is distinct from old.status)
  execute function public.release_order_reservation();

-- Free what earlier cancellations left behind.
insert into public.inventory_movements (variant_id, order_id, reason, quantity, note)
select m.variant_id, m.order_id, 'release', sum(case m.reason when 'reserve' then m.quantity else -m.quantity end),
  'Left reserved by a cancelled order'
from public.inventory_movements m
join public.orders o on o.id = m.order_id
where o.status in ('cancelled', 'refunded') and m.reason in ('reserve', 'release', 'sale')
group by m.variant_id, m.order_id
having sum(case m.reason when 'reserve' then m.quantity else -m.quantity end) > 0
order by m.variant_id;

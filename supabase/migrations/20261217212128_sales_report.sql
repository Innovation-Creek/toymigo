-- Console dashboard: paid sales per day, best sellers and carrier mix over the last N days.
-- Runs as the caller, so RLS still decides which orders count; staff only.
create function public.sales_report(p_days integer default 30) returns jsonb
language plpgsql stable
set search_path = ''
as $$
declare
  v_since timestamptz;
  v_result jsonb;
begin
  if not (public.can('support') or public.can('fulfilment')) then
    raise exception 'staff only' using errcode = '42501';
  end if;
  if p_days not between 1 and 366 then
    raise exception 'p_days must be 1–366' using errcode = '22023';
  end if;
  -- Ghana is UTC all year, so calendar days are UTC days.
  v_since := date_trunc('day', now()) - make_interval(days => p_days - 1);

  with sold as (
    select o.* from public.orders o
    where o.paid_at >= v_since and o.status in ('paid', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivered')
  )
  select jsonb_build_object(
    'days', (
      select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'orders', coalesce(s.orders, 0), 'revenue_pesewas', coalesce(s.revenue, 0)) order by d.day), '[]')
      from generate_series(v_since::date, now()::date, interval '1 day') as d (day)
      left join (select paid_at::date as day, count(*) as orders, sum(total_pesewas) as revenue from sold group by 1) s on s.day = d.day::date
    ),
    'top_products', (
      select coalesce(jsonb_agg(t order by t.units desc, t.name), '[]') from (
        select oi.product_name as name, sum(oi.quantity) as units, sum(oi.line_total_pesewas) as revenue_pesewas
        from public.order_items oi join sold on sold.id = oi.order_id
        group by oi.product_name order by units desc, name limit 5
      ) t
    ),
    'carriers', (
      select coalesce(jsonb_agg(c order by c.orders desc), '[]') from (
        select carrier_code, count(*) as orders from sold group by carrier_code
      ) c
    )
  ) into v_result;
  return v_result;
end;
$$;
revoke execute on function public.sales_report(integer) from public, anon;
grant execute on function public.sales_report(integer) to authenticated;

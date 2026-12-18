-- Price-drop and back-in-stock alerts (OD-11, settled for Phase 4). A customer asks once per
-- product; the first price drop or restock queues one notification and removes the alert.
create type public.alert_kind as enum ('price_drop', 'back_in_stock');

create table public.product_alerts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  kind public.alert_kind not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, kind)
);
create index product_alerts_product_idx on public.product_alerts (product_id, kind);
create trigger product_alerts_set_updated_at before update on public.product_alerts
  for each row execute function public.set_updated_at();

alter table public.product_alerts enable row level security;
create policy product_alerts_own_read on public.product_alerts for select to authenticated using (user_id = auth.uid());
create policy product_alerts_own_insert on public.product_alerts for insert to authenticated with check (user_id = auth.uid());
create policy product_alerts_own_delete on public.product_alerts for delete to authenticated using (user_id = auth.uid());
revoke all on public.product_alerts from anon;
revoke insert, update on public.product_alerts from authenticated;
grant insert (user_id, product_id, kind) on public.product_alerts to authenticated;

create function public.fire_product_alerts() returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_kind public.alert_kind;
  v_product record;
begin
  if new.price_pesewas < old.price_pesewas then
    v_kind := 'price_drop';
  elsif old.stock_on_hand - old.stock_reserved <= 0 and new.stock_on_hand - new.stock_reserved > 0 then
    v_kind := 'back_in_stock';
  else
    return null;
  end if;
  select id, slug, name, status into v_product from public.products where id = new.product_id;
  if v_product.status <> 'published' then
    return null;
  end if;

  with spent as (
    delete from public.product_alerts
    where product_id = new.product_id and kind = v_kind
    returning user_id
  )
  insert into public.notifications (user_id, channel, kind, title, body, data)
  select user_id, 'push', v_kind::text,
    case v_kind when 'price_drop' then 'Price drop' else 'Back in stock' end,
    case v_kind when 'price_drop' then v_product.name || ' now costs less. Have a look before it goes.'
                else v_product.name || ' is back in stock.' end,
    jsonb_build_object('product_slug', v_product.slug)
  from spent;
  return null;
end;
$$;
revoke execute on function public.fire_product_alerts() from public, anon, authenticated;
create trigger product_variants_fire_alerts after update of price_pesewas, stock_on_hand, stock_reserved on public.product_variants
  for each row execute function public.fire_product_alerts();

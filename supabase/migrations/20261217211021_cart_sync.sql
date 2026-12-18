-- Signed-in carts follow the customer across devices. The device cart stays the working copy;
-- save_cart(merge => true) at sign-in combines it with the saved cart, later calls replace it.
create function public.save_cart(p_lines jsonb, p_merge boolean default false)
returns table (variant_id uuid, quantity integer)
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_cart uuid;
  v_combined jsonb;
begin
  if v_user is null then
    raise exception 'sign in to save a cart' using errcode = '42501';
  end if;
  if jsonb_typeof(p_lines) is distinct from 'array' or jsonb_array_length(p_lines) > 20 then
    raise exception 'lines must be an array of at most 20 items' using errcode = '22023';
  end if;

  insert into public.carts (user_id) values (v_user) on conflict (user_id) do nothing;
  select id into v_cart from public.carts where user_id = v_user;

  select coalesce(jsonb_agg(jsonb_build_object('variant_id', c.variant_id, 'quantity', c.quantity)), '[]')
    into v_combined
  from (
    select x.variant_id, max(x.quantity) as quantity
    from (
      select (l ->> 'variantId')::uuid as variant_id, least(greatest((l ->> 'quantity')::integer, 1), 10) as quantity
        from jsonb_array_elements(p_lines) l where l ->> 'variantId' is not null
      union all
      select ci.variant_id, ci.quantity from public.cart_items ci where p_merge and ci.cart_id = v_cart
    ) x
    -- Only variants the customer can still see (published); unknown IDs are dropped, not errors.
    where exists (select 1 from public.product_variants v where v.id = x.variant_id)
    group by x.variant_id
    order by x.variant_id
    limit 20
  ) c;

  delete from public.cart_items ci where ci.cart_id = v_cart;
  insert into public.cart_items (cart_id, variant_id, quantity)
    select v_cart, r.variant_id, r.quantity from jsonb_to_recordset(v_combined) as r (variant_id uuid, quantity integer);
  update public.carts set updated_at = now() where id = v_cart;

  return query select ci.variant_id, ci.quantity from public.cart_items ci where ci.cart_id = v_cart order by ci.created_at, ci.variant_id;
end;
$$;
revoke execute on function public.save_cart(jsonb, boolean) from public, anon;
grant execute on function public.save_cart(jsonb, boolean) to authenticated;

-- Checkout empties the saved cart. The apps clear the device cart too, but they leave for
-- Paystack before a debounced save can run, and the sign-in merge would bring the items back.
create function public.clear_cart_on_order() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  delete from public.cart_items ci using public.carts c where c.id = ci.cart_id and c.user_id = new.user_id;
  return null;
end;
$$;
revoke execute on function public.clear_cart_on_order() from public, anon, authenticated;
create trigger orders_clear_cart after insert on public.orders
  for each row execute function public.clear_cart_on_order();

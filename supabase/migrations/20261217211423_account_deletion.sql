-- "Delete my account" (privacy policy §8, app store rules). Called only by the account-delete
-- Edge Function. Personal data goes now; orders stay for tax records (with their delivery
-- snapshot), so a customer with orders keeps an anonymous, banned auth user instead of none.
create function public.erase_customer_data(p_user uuid) returns text
language plpgsql security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.staff_roles where user_id = p_user) then
    raise exception 'staff_account';
  end if;
  if exists (select 1 from public.orders where user_id = p_user
             and status in ('pending_payment', 'paid', 'on_hold', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivery_failed')) then
    raise exception 'order_in_progress';
  end if;

  delete from public.addresses where user_id = p_user;
  delete from public.wishlists where user_id = p_user;
  delete from public.carts where user_id = p_user;
  delete from public.notifications where user_id = p_user;
  delete from public.reviews where user_id = p_user;
  delete from public.product_alerts where user_id = p_user; -- table from a later migration; plpgsql resolves it at run time
  update public.profiles set full_name = null, phone = null, email = null, expo_push_token = null,
    marketing_opt_in = false, city = null, child_age_groups = '{}' where id = p_user;

  if not exists (select 1 from public.orders where user_id = p_user) then
    return 'no_orders'; -- the Edge Function deletes the auth user, which cascades
  end if;
  -- Orders reference the user, so the auth row stays, holding nothing that identifies them.
  update auth.users set email = 'deleted-' || p_user || '@deleted.invalid', phone = null, email_change = '', phone_change = '',
    raw_user_meta_data = '{}'::jsonb, banned_until = 'infinity' where id = p_user;
  delete from auth.identities where user_id = p_user;
  delete from auth.mfa_factors where user_id = p_user;
  delete from auth.sessions where user_id = p_user;
  delete from auth.refresh_tokens where user_id = p_user::text;
  return 'has_orders';
end;
$$;
revoke execute on function public.erase_customer_data(uuid) from public, anon, authenticated;

-- Admins create and edit promo codes in the console. No deletes (orders reference them): switch
-- one off instead. uses_count is only ever moved by create_order.
create policy promotions_admin_insert on public.promotions for insert to authenticated
  with check (public.can('admin'));
create policy promotions_admin_update on public.promotions for update to authenticated
  using (public.can('admin')) with check (public.can('admin'));
revoke insert, update, delete on public.promotions from authenticated;
grant insert (code, kind, value, min_subtotal_pesewas, max_uses, starts_at, ends_at, is_active) on public.promotions to authenticated;
grant update (kind, value, min_subtotal_pesewas, max_uses, starts_at, ends_at, is_active) on public.promotions to authenticated;
alter table public.promotions add constraint promotions_window check (ends_at is null or starts_at is null or ends_at > starts_at);

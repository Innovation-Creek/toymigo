-- Foundation: extensions, shared enums, helpers used by every later migration.

create extension if not exists pg_trgm with schema extensions;

create type public.content_status as enum ('draft', 'scheduled', 'published', 'archived');

create type public.staff_role as enum ('admin', 'catalogue_manager', 'content_editor', 'fulfilment', 'support');

-- Must match ORDER_STATUSES in packages/core/src/order-status.ts.
create type public.order_status as enum (
  'pending_payment', 'paid', 'payment_failed', 'on_hold', 'packing', 'ready_for_dispatch',
  'out_for_delivery', 'delivered', 'delivery_failed', 'cancelled', 'refunded'
);

create function public.set_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- True when the session passed MFA (TOTP). Staff writes require it.
create function public.mfa_ok() returns boolean
language sql stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

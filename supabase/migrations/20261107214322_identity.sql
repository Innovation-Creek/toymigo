-- Identity: customer profiles, staff roles and the role helpers RLS policies use.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text check (char_length(full_name) <= 120),
  phone text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text check (char_length(email) <= 254),
  expo_push_token text check (char_length(expo_push_token) <= 200),
  marketing_opt_in boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.staff_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.staff_role not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, role)
);

create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger staff_roles_set_updated_at before update on public.staff_roles
  for each row execute function public.set_updated_at();

-- Profile row on sign-up. Phone is only copied when auth already holds it in E.164.
create function public.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, phone)
  values (
    new.id,
    new.email,
    case when new.phone ~ '^[1-9][0-9]{7,14}$' then '+' || new.phone
         when new.phone ~ '^\+[1-9][0-9]{7,14}$' then new.phone end
  );
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Role helpers. Security definer so policies can read staff_roles without exposing it.
create function public.has_role(wanted public.staff_role) returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.staff_roles
    where user_id = auth.uid() and role in (wanted, 'admin')
  );
$$;

create function public.is_staff() returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (select 1 from public.staff_roles where user_id = auth.uid());
$$;

-- The check every staff write policy uses: holds the role AND passed MFA.
create function public.can(wanted public.staff_role) returns boolean
language sql stable
set search_path = ''
as $$
  select public.has_role(wanted) and public.mfa_ok();
$$;

-- anon needs execute too: public read policies call can(), which is false without a session.
revoke execute on function public.has_role(public.staff_role), public.is_staff(),
  public.can(public.staff_role), public.mfa_ok() from public;
grant execute on function public.has_role(public.staff_role), public.is_staff(),
  public.can(public.staff_role), public.mfa_ok() to anon, authenticated;

-- RLS
alter table public.profiles enable row level security;
alter table public.staff_roles enable row level security;

create policy profiles_select_own_or_support on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.can('support'));

create policy profiles_update_own on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Customers may edit only these columns of their own row.
revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (full_name, phone, email, expo_push_token, marketing_opt_in) on public.profiles to authenticated;

create policy staff_roles_select_own_or_admin on public.staff_roles
  for select to authenticated
  using (user_id = auth.uid() or public.can('admin'));

create policy staff_roles_insert_admin on public.staff_roles
  for insert to authenticated
  with check (public.can('admin'));

create policy staff_roles_delete_admin on public.staff_roles
  for delete to authenticated
  using (public.can('admin'));

revoke update on public.staff_roles from anon, authenticated;
revoke all on public.profiles, public.staff_roles from anon;
grant select on public.profiles, public.staff_roles to anon; -- RLS returns nothing; keeps errors generic

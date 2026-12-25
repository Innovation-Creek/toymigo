-- Save the name typed at sign-up (both apps send it as full_name). It is customer input, so it is
-- trimmed and cut to the column's limit: a bad name must never stop an account being created.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, phone, full_name)
  values (
    new.id,
    new.email,
    case when new.phone ~ '^[1-9][0-9]{7,14}$' then '+' || new.phone
         when new.phone ~ '^\+[1-9][0-9]{7,14}$' then new.phone end,
    nullif(left(btrim(new.raw_user_meta_data ->> 'full_name'), 120), '')
  );
  return new;
end;
$$;

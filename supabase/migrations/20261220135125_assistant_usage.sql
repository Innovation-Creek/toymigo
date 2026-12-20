-- Shopping assistant (AD-24): a daily message limit per person, kept by assistant-chat.
-- subject is "user:<uuid>" or "visitor:<sha-256 of the day and IP>"; chats themselves are never stored.
create table public.assistant_usage (
  subject text not null check (char_length(subject) <= 100),
  day date not null default (now() at time zone 'Africa/Accra')::date,
  messages integer not null default 0 check (messages >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (subject, day)
);
alter table public.assistant_usage enable row level security;
-- No policies: only assistant-chat (service role) reads or writes it.
create trigger assistant_usage_set_updated_at before update on public.assistant_usage
  for each row execute function public.set_updated_at();

-- Counts one message; false once the subject has used p_limit today, or once everyone together has
-- used p_daily_cap (kept in the subject '*'), which puts a hard ceiling on the day's API spend.
-- shortcut: old days are never pruned; add a cron delete if the table grows past a few hundred thousand rows.
create function public.assistant_take_quota(p_subject text, p_limit integer, p_daily_cap integer default null) returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare
  v_ok boolean;
begin
  if p_daily_cap is not null then
    insert into public.assistant_usage as u (subject, messages) values ('*', 1)
    on conflict (subject, day) do update set messages = u.messages + 1 where u.messages < p_daily_cap
    returning true into v_ok;
    if v_ok is null then return false; end if;
  end if;
  insert into public.assistant_usage as u (subject, messages) values (p_subject, 1)
  on conflict (subject, day) do update set messages = u.messages + 1 where u.messages < p_limit
  returning true into v_ok;
  if v_ok is null and p_daily_cap is not null then
    -- The person is over their own limit: give the shop-wide slot back.
    update public.assistant_usage set messages = messages - 1
    where subject = '*' and day = (now() at time zone 'Africa/Accra')::date;
  end if;
  return coalesce(v_ok, false);
end;
$$;
revoke execute on function public.assistant_take_quota(text, integer, integer) from public, anon, authenticated;

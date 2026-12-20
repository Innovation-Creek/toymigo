-- Shopping assistant in chat apps (AD-25): Telegram first; Messenger, Instagram and X later.
-- A chat app sends one message at a time, so the server keeps the recent conversation:
-- at most 20 messages, forgotten 7 days after the last one (owner's choice, 2026-12-20).
-- Keyed by a hash of the chat id, so no chat-app id is stored. Only Edge Functions (service role) touch it.
create table public.assistant_conversations (
  channel text not null check (channel ~ '^[a-z_]+$'),
  conversation_key text not null check (char_length(conversation_key) <= 100),
  turns jsonb not null default '[]'::jsonb
    check (jsonb_typeof(turns) = 'array' and jsonb_array_length(turns) <= 20),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (channel, conversation_key)
);
alter table public.assistant_conversations enable row level security;
-- No policies: customers, visitors and staff have no access; the functions use the service role.
create trigger assistant_conversations_set_updated_at before update on public.assistant_conversations
  for each row execute function public.set_updated_at();

-- Chat-app deliveries go through webhook_events like Paystack's, so a retry is never answered twice.
alter table public.webhook_events drop constraint webhook_events_provider_check;
alter table public.webhook_events add constraint webhook_events_provider_check
  check (provider in ('paystack', 'yango', 'telegram'));

-- Deletes conversations past the 7-day memory; returns how many. The functions also ignore old ones when reading.
create function public.assistant_forget_old_conversations() returns integer
language sql security definer
set search_path = ''
as $$
  with gone as (
    delete from public.assistant_conversations where updated_at < now() - interval '7 days' returning 1
  )
  select count(*)::integer from gone;
$$;
revoke execute on function public.assistant_forget_old_conversations() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('assistant-forget', '17 3 * * *', 'select public.assistant_forget_old_conversations()');
  else
    raise warning 'pg_cron is missing: old assistant conversations are NOT deleted on a schedule';
  end if;
end;
$$;

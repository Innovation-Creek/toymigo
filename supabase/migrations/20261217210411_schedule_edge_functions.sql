-- Run the queue workers on a schedule: payments-reconcile (lost webhooks, expired holds),
-- notify (push/SMS queue) and delivery-sync (Yango status).
-- The URL and secret live in Vault, set once per environment:
--   select vault.create_secret('https://<ref>.supabase.co/functions/v1', 'functions_url');
--   select vault.create_secret('<same value as the CRON_SECRET function secret>', 'cron_secret');
-- Until both exist the jobs do nothing, so a fresh environment is safe.
create schema if not exists jobs;
revoke all on schema jobs from public, anon, authenticated;

create or replace function jobs.call_function(p_name text)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_secret text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'functions_url';
  select decrypted_secret into v_secret from vault.decrypted_secrets where name = 'cron_secret';
  if v_url is null or v_secret is null then
    return null;
  end if;
  return net.http_post(
    url := rtrim(v_url, '/') || '/' || p_name,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', v_secret),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
end;
$$;
revoke all on function jobs.call_function(text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_net')
     and exists (select 1 from pg_extension where extname = 'pg_cron') then
    create extension if not exists pg_net;
    perform cron.schedule('payments-reconcile', '*/10 * * * *', 'select jobs.call_function(''payments-reconcile'')');
    perform cron.schedule('notify', '* * * * *', 'select jobs.call_function(''notify'')');
    perform cron.schedule('delivery-sync', '*/2 * * * *', 'select jobs.call_function(''delivery-sync'')');
  else
    raise warning 'pg_cron or pg_net is missing: background jobs NOT scheduled (see docs/architecture.md)';
  end if;
end;
$$;

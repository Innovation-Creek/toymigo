-- New hosted projects no longer grant the API roles access to new tables. The migrations after
-- this one start from those grants and revoke what each role must not have; RLS limits the rows.
alter default privileges for role postgres in schema public
  grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant usage, select, update on sequences to anon, authenticated, service_role;
alter default privileges for role postgres in schema public
  grant execute on functions to anon, authenticated, service_role;

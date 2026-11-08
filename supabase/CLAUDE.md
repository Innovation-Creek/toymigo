# supabase/ — backend rules

Postgres schema, RLS, SQL functions, Edge Functions and seed data. Read `../docs/data-model.md`, `../docs/payments.md`, `../docs/delivery.md` and `../docs/security.md` before changing anything here.

## Migrations

- Create with `supabase migration new <snake_case_name>`; never edit a migration that has reached staging — add a new one.
- Order of the initial set: `foundation` (extensions, enums, helpers) → `identity` → `catalogue` → `content` → `commerce` (incl. carriers, zones, rates, deliveries) → `platform` (webhook_events, notifications, audit) → `functions` → `rls` → `storage` → `cron`.
- Every table: `enable row level security`, policies, `set_updated_at` trigger, audit trigger if staff can edit it.
- Money: `bigint` `*_pesewas` columns with `check (x >= 0)`; currency `char(3) default 'GHS' check (currency = 'GHS')`.
- Security-definer functions: `set search_path = public`, `revoke execute ... from public, anon, authenticated` unless customers or staff must call them; then check roles inside.
- pg_cron and pg_net steps must be guarded (`if exists (select 1 from pg_extension where extname = 'pg_cron')`) so local resets don't fail.

## Tests

- pgTAP files in `tests/`, one per domain. Run `supabase test db`.
- RLS tests set `request.jwt.claims` for: anon, customer A, customer B, staff without `aal2`, staff with `aal2`.
- Cover: stock never negative, reservation release, `mark_order_paid` idempotency and amount mismatch, illegal status transitions rejected.

## Edge Functions (`functions/`)

- Deno. Import packages with `npm:` specifiers; shared code in `functions/_shared/`.
- Pattern: CORS → parse + zod-validate → auth (`getUser` from the bearer token) → role check if staff → work → JSON response with a stable error shape `{ error: { code, message } }`.
- Use the service-role client only inside functions; pass the user's JWT client when RLS should apply.
- Webhooks: verify signature first, store in `webhook_events`, process idempotently, return 500 on failure so the provider retries.
- Cron-triggered functions check `x-cron-secret` against `CRON_SECRET`.
- Carriers: only through `_shared/carriers/` adapters. `CARRIER_MODE=stub` must work everywhere for local and staging.
- Never log full phone numbers, addresses or Paystack payloads with customer data; mask them.

## Seed (`seed.sql`)

Carriers (`yango`, `speedaf`, `ghana_post_ems`), an Accra zone polygon placeholder, sample Speedaf/EMS rates for all 16 regions, categories, a few demo ride-on products, home sections and CMS pages. Seed data must be obviously fake (no real customer data).

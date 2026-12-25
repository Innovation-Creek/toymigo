# ToyMigo — Claude Code project guide

ToyMigo ("Your Little One's Playtime Friend") is a Ghana-based online toy shop focused on ride-on toys.
This monorepo holds three apps on one Supabase backend:

- `apps/mobile` — customer app (Expo / React Native, iOS + Android)
- `apps/web` — customer storefront (Next.js App Router)
- `apps/console` — staff console that is also the CMS (Next.js)
- `supabase/` — Postgres schema, RLS, Edge Functions, seed data
- `packages/` — shared TypeScript: `core` (types, rules), `api` (queries), `design-tokens`

Read `docs/architecture.md` before any structural change. The full design lives there and in the other files under `docs/`.

## Non-negotiable rules

1. **Money is integer pesewas** (`bigint`, GHS × 100) everywhere: database, functions, apps. Format only at the edge with `formatGHS()` from `@toymigo/core`. Never use floats for money.
2. **The server sets prices, totals and stock.** Clients send only variant IDs, quantities, address ID and chosen carrier. Never trust a total from a client.
3. **Only a verified payment marks an order paid**: Paystack's signed webhook (or the reconcile job) for online orders, and an Admin with MFA through `confirm_offline_payment()` for offline ones (AD-27). Redirects and app callbacks only show status; they never change it.
4. **Clients never call Paystack, Yango, Speedaf or Ghana Post directly.** All provider calls go through Edge Functions in `supabase/functions/`.
5. **One carrier per order, chosen from the address**: Yango inside the Accra zone (automatic); outside it the customer picks Speedaf Ghana or Ghana Post EMS. All carriers go through the adapter in `supabase/functions/_shared/carriers/`. See `docs/delivery.md`.
6. **Every table has RLS enabled** with explicit policies. The service-role key is used only inside Edge Functions, never in an app bundle or the console.
7. **Staff writes need a role and MFA** (`public.can('<role>')` = `has_role()` + `aal2`). Never add a policy that lets a customer write to `orders`, `payments`, `deliveries` or stock columns.
8. **Order status changes follow the state machine** in `docs/data-model.md`; the DB trigger enforces it and writes `order_events`.
9. **Stock changes only through `inventory_movements`** via the SQL functions — never a direct `update product_variants set stock_on_hand = ...`.
10. **No secrets in code.** Use `.env.local` (apps) and `supabase secrets set` (functions). `.env.example` lists every variable.

## Commands

```bash
pnpm install                 # install all workspaces
pnpm dev                     # run web + console (turbo)
pnpm --filter mobile start   # Expo dev server
pnpm lint && pnpm typecheck  # must pass before a PR
pnpm test                    # unit tests (vitest) across packages

supabase start               # local Postgres, Auth, Storage, Functions
supabase db reset            # re-apply migrations + seed.sql
supabase migration new <name>
supabase test db             # pgTAP tests in supabase/tests
supabase functions serve     # run Edge Functions locally
pnpm gen:types               # regenerate packages/core/src/database.types.ts
```

After changing any migration, run `supabase db reset`, `supabase test db` and `pnpm gen:types`, then fix type errors.

## Conventions

- TypeScript strict mode everywhere. Validate all function inputs with zod schemas from `@toymigo/core`.
- Database: snake_case tables and columns, plural table names, `uuid` primary keys (`gen_random_uuid()`), `created_at` / `updated_at` with the `set_updated_at` trigger.
- Migrations are forward-only and must stay compatible with the previous app release (old mobile builds stay in the field). Add columns as nullable or with defaults; remove in a later release.
- Edge Functions: one folder per function, shared code in `supabase/functions/_shared/`. Each function validates input, checks auth/role, does its work, returns JSON. Webhooks are idempotent via `webhook_events`.
- Shared logic goes in `packages/core` (pure, no I/O) or `packages/api` (Supabase queries). Apps don't duplicate it.
- UI copy is plain English for Ghanaian parents; prices shown as `GH₵ 1,250.00`.
- Phone numbers stored in E.164 (`+233...`). Addresses carry a GhanaPost GPS code and a map pin.

## Definition of done

- Types, lint and tests pass; new SQL has pgTAP tests, including RLS cases for anon, customer and staff.
- Any new table has RLS enabled and policies reviewed (`/review-security`).
- Money, stock and order-status changes go through the existing functions.
- Docs under `docs/` updated when behaviour or decisions change.

## Where things are decided

- `docs/decisions.md` — architecture decisions (AD-x) and open decisions (OD-x). Don't build against an open decision without asking; flag it instead.
- `docs/roadmap.md` — phases and gates. Work in the current phase unless told otherwise.

## Project slash commands

`/new-migration`, `/new-edge-function`, `/add-carrier`, `/review-security`, `/phase-status` — see `.claude/commands/`.

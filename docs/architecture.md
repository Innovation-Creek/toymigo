# Architecture

Three apps share one Supabase project per environment. Apps read published content and the user's own records directly, guarded by Row Level Security. Anything that changes money, stock or delivery state goes through an Edge Function running with server-only keys.

```mermaid
flowchart TB
  subgraph Clients["Customer and staff apps"]
    M["Mobile app<br/>Expo · iOS + Android"]
    W["Web storefront<br/>Next.js on Vercel"]
    C["Staff console + CMS<br/>Next.js · staff MFA"]
  end

  subgraph SB["Supabase (one project per environment)"]
    AUTH["Auth<br/>Phone OTP, email, Google, MFA"]
    PG["Postgres + RLS"]
    ST["Storage<br/>product images, invoices"]
    RT["Realtime<br/>order status, home updates"]
    EF["Edge Functions<br/>checkout, payments, delivery"]
    JOBS["pg_cron + Queues<br/>retries, polling, reminders"]
  end

  PS["Paystack<br/>MoMo + card, signed webhook"]
  CAR["Delivery carriers<br/>Yango (Accra, API)<br/>Speedaf, Ghana Post EMS (staff-booked)"]
  MSG["Messaging<br/>Expo Push, WhatsApp, SMS, email"]

  M & W & C -->|supabase-js + user session| SB
  EF <-->|initialize, verify, webhook| PS
  EF -->|quote, book, track| CAR
  EF --> MSG
```

## Key decisions

| # | Decision | Why |
| --- | --- | --- |
| AD-1 | Supabase is the only backend; no separate app server | One database, auth and storage; less to run |
| AD-2 | CMS built into the staff console on the same database | One auth model, one RLS policy set, one deploy |
| AD-3 | Monorepo: Expo mobile, Next.js storefront, Next.js console, shared TS packages | Shared types, API client and business rules |
| AD-4 | Server sets prices, totals and stock; clients send IDs and quantities only | Stops tampered carts and overselling |
| AD-5 | Paystack webhook is the source of truth for "paid" (offline payments: an Admin confirms, AD-27) | Redirects and callbacks can be lost or faked |
| AD-6 | One carrier per order, set by the address: Yango in Accra; customer picks Speedaf or Ghana Post EMS elsewhere; nothing booked before payment, except pay on delivery (AD-27) | Same-day where Yango operates, nationwide reach elsewhere, behind one adapter |
| AD-7 | Money stored as integer pesewas | No rounding errors; matches Paystack subunits |

Full list with alternatives: [`decisions.md`](decisions.md).

## Tech stack

| Layer | Choice |
| --- | --- |
| Mobile | Expo (React Native), Expo Router, NativeWind; EAS Build + EAS Update |
| Web storefront | Next.js App Router on Vercel; server-rendered catalogue with revalidation |
| Console + CMS | Next.js on Vercel (separate domain), shadcn/ui, TanStack Table, Tiptap (JSON) |
| Client data | supabase-js, TanStack Query, Zustand (cart, persisted locally) |
| Database | Supabase Postgres, RLS on every table, pg_trgm search |
| Auth | Supabase Auth: phone OTP (primary), email, Google; TOTP MFA for staff |
| Files | Supabase Storage + image transformations |
| Server logic | Edge Functions (Deno) + Postgres functions |
| Jobs | pg_cron + Supabase Queues (pgmq) |
| Notifications | Expo Push; WhatsApp Cloud API (AD-26); SMS via a Ghana gateway (OD-1); transactional email |
| Observability | Sentry, PostHog, Supabase logs |
| Tooling | pnpm workspaces, Turborepo, Supabase CLI, GitHub Actions |

## Repository layout

```
toymigo/
├─ apps/
│  ├─ mobile/        Expo app (customer)
│  ├─ web/           Next.js storefront (customer)
│  └─ console/       Next.js staff console + CMS
├─ packages/
│  ├─ core/          DB types (generated), zod schemas, money, order status, cart rules
│  ├─ api/           typed queries and mutations used by all apps
│  └─ design-tokens/ colours, type scale, spacing
├─ supabase/
│  ├─ migrations/    schema, RLS, functions, triggers
│  ├─ functions/     checkout-create, delivery-options, paystack-webhook,
│  │                 delivery-dispatch, delivery-sync, payments-reconcile, notify
│  ├─ tests/         pgTAP tests
│  └─ seed.sql       carriers, rates, Accra zone, categories, demo products, CMS pages
└─ docs/
```

## Edge Functions

| Function | Caller | Does |
| --- | --- | --- |
| `delivery-options` | Customer apps | Returns the carrier options and fees for a cart + address |
| `checkout-create` | Customer apps | Validates cart, prices it, reserves stock, creates order, initializes Paystack |
| `paystack-webhook` | Paystack | Verifies signature, re-verifies transaction, marks order paid |
| `payments-reconcile` | pg_cron (10 min) | Verifies pending payments with Paystack; releases expired reservations |
| `delivery-dispatch` | Console (fulfilment) | Books the order's carrier via the adapter |
| `delivery-sync` | pg_cron (2 min) / Yango callback | Pulls status from carriers and updates deliveries and orders |
| `refund-process` | Console (on approval), pg_cron (each minute) | Sends approved refunds to Paystack and polls them until settled |
| `assistant-chat` | Web and app "Ask ToyMigo" (visitors and customers) | Answers shopping questions with the configured AI provider (Claude by default, or Gemini / OpenRouter) and read-only tools; daily limit per person; stores no chats (AD-24) |
| `assistant-webhook` | Chat apps: `/assistant-webhook/telegram` (Messenger, Instagram, X later) | Same assistant for chat-app customers (as visitors); checks the app's secret or signature, remembers each chat's last 20 messages for 7 days, replies through the app (AD-25) |
| `notify` | pg_cron (each minute) | Sends queued push, WhatsApp (AD-26), SMS and email |
| `paystack-test` | Console (admin, MFA) | Reports the Paystack mode and whether the key works |
| `whatsapp-test` | Console (admin, MFA) | Sends one sample order update with the saved WhatsApp settings |

pg_cron calls these four through `jobs.call_function()` with pg_net. Each environment needs two Vault secrets, set once in the SQL editor; until they exist the jobs do nothing:

```sql
select vault.create_secret('https://<project-ref>.supabase.co/functions/v1', 'functions_url');
select vault.create_secret('<same value as the CRON_SECRET function secret>', 'cron_secret');
```

New hosted projects don't grant the API roles access to new tables; `20261107214300_api_default_privileges.sql` restores the grants the later migrations revoke from. `seed.sql` never runs on production: carriers, the Accra zone and the rate rows are inserted once by SQL (the console only edits them), switched off until real values are in.

Enable pg_cron and pg_net (Dashboard → Database → Extensions) **before** the first deploy. If the migrations ran without them they print a warning and schedule nothing; after enabling them, schedule the jobs once by hand and check `select jobname, schedule from cron.job;` lists all four:

```sql
select cron.schedule('payments-reconcile', '*/10 * * * *', 'select jobs.call_function(''payments-reconcile'')');
select cron.schedule('notify', '* * * * *', 'select jobs.call_function(''notify'')');
select cron.schedule('delivery-sync', '*/2 * * * *', 'select jobs.call_function(''delivery-sync'')');
select cron.schedule('refund-process', '* * * * *', 'select jobs.call_function(''refund-process'')');
```

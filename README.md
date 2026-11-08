# ToyMigo

*Your Little One's Playtime Friend* — online toy shop for Ghana, focused on ride-on toys.

| Part | Path | Stack |
| --- | --- | --- |
| Customer mobile app | `apps/mobile` | Expo (React Native), Expo Router |
| Customer web storefront | `apps/web` | Next.js (App Router), Tailwind |
| Staff console + CMS | `apps/console` | Next.js, shadcn/ui |
| Backend | `supabase/` | Supabase: Postgres + RLS, Auth, Storage, Edge Functions, Realtime |
| Shared code | `packages/` | TypeScript: `core`, `api`, `design-tokens` |

Payments: **Paystack** (mobile money + card, GHS).
Delivery: **Yango** inside Accra; **Speedaf Ghana** or **Ghana Post EMS** elsewhere.

## Getting started

Prerequisites: Node 20+, pnpm 9+, Supabase CLI, Docker (for the local Supabase stack), Expo Go or a dev build for mobile.

```bash
cp .env.example .env.local        # fill in values
pnpm install
supabase start
supabase db reset                 # schema + seed data
pnpm gen:types
pnpm dev                          # web on :3000, console on :3001
pnpm --filter mobile start
```

## Documentation

- [`docs/architecture.md`](docs/architecture.md) — system overview and key decisions
- [`docs/data-model.md`](docs/data-model.md) — tables, rules, order state machine
- [`docs/payments.md`](docs/payments.md) — Paystack flow and webhook handling
- [`docs/delivery.md`](docs/delivery.md) — carriers, zones, adapter, staff workflow
- [`docs/cms.md`](docs/cms.md) — content types, roles, publishing
- [`docs/security.md`](docs/security.md) — access model, data protection
- [`docs/environments.md`](docs/environments.md) — environments, CI/CD, NFR targets
- [`docs/decisions.md`](docs/decisions.md) — decisions made and still open
- [`docs/roadmap.md`](docs/roadmap.md) — phases, gates, checklists

Working with Claude Code: start with [`CLAUDE.md`](CLAUDE.md).

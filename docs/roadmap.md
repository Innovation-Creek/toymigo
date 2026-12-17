# Roadmap

Five phases, each ending at a gate that proves the phase works before the next starts. Phase lengths to be set with the delivery team. The web storefront ships before the mobile app so checkout and delivery are proven on one client first.

**Current phase:** Phase 0 — Foundations (closing: staging/production projects and phone/Google login remain). Phase 1 — Catalogue and CMS is under way in parallel. A working demo of Phases 1–3 runs locally with stub payments and couriers: see [`demo.md`](demo.md).

## Phase 0 · Foundations
- [x] Monorepo: pnpm workspaces, Turborepo, TS strict, ESLint, Prettier
- [ ] Supabase projects: local ✓, staging, production
- [x] Migrations: foundation, identity, catalogue, content, commerce, carriers, platform
- [x] RLS policies + pgTAP tests for every table
- [ ] Auth: phone OTP (OD-1 provider), email ✓, Google; staff TOTP MFA ✓
- [x] `packages/core` (money, statuses, zod schemas), `packages/api`, `packages/design-tokens`
- [x] CI: lint, typecheck, tests, migration check

**Gate:** migrations and RLS tests pass in CI; staff sign in with MFA.

## Phase 1 · Catalogue and CMS
- [ ] Console: products ✓, variants ✓, media upload ✓, stock adjust ✓, categories ✓, brands (pick only; no brand management yet), collections ✓
- [ ] Console CMS: home composer ✓, banners, pages (blocks) ✓, announcements ✓, FAQs ✓, settings
- [ ] Preview, scheduling ✓, revisions ✓, revalidation webhook ✓
- [x] Web storefront: home, category, search, product, CMS pages; SEO metadata, sitemap

**Gate:** the content team runs the homepage and catalogue without engineers.

## Phase 2 · Checkout and delivery
- [ ] Cart (local + synced), addresses with map pin + GhanaPost GPS
- [ ] `delivery-options`, carrier adapter (Yango, Speedaf, EMS, stub), Accra zone, rate tables
- [ ] `checkout-create`, Paystack initialize, `paystack-webhook`, `payments-reconcile`
- [ ] Order tracking page (Realtime), receipts by SMS + push
- [ ] Console order desk: statuses, To-book queue, waybill entry, refunds
- [ ] `delivery-dispatch`, `delivery-sync`

**Gate:** paid orders delivered end to end in staging and in a live pilot (Accra via Yango and at least one Speedaf and one EMS order).

## Phase 3 · Mobile app and launch
- [ ] Expo app at parity with web: browse, cart, checkout, tracking, account
- [ ] Push notifications, deep links, preview links
- [ ] Load test checkout; DPC registration; privacy notice
- [ ] App Store and Play Store submission

**Gate:** store approval, load test passed, registration complete.

## Phase 4 · Growth
- [ ] Promotions and coupons UI, reviews, age-based recommendations
- [ ] Loyalty, analytics dashboards
- [ ] API booking for Speedaf and EMS when offered

# Roadmap

Five phases, each ending at a gate that proves the phase works before the next starts. Phase lengths to be set with the delivery team. The web storefront ships before the mobile app so checkout and delivery are proven on one client first.

**Current phase:** Phase 0 — Foundations (closing: staging/production projects and phone/Google login remain). The software for Phases 1–4 is built except where a decision, account or provider is missing (map pin, SMS, universal links, loyalty, Speedaf/EMS APIs). No gate has been passed yet: each needs staging, live provider accounts, a staff trial, a pilot, or store review. A working demo runs locally with stub payments and couriers: see [`demo.md`](demo.md).

## Phase 0 · Foundations
- [x] Monorepo: pnpm workspaces, Turborepo, TS strict, ESLint, Prettier
- [ ] Supabase projects: local ✓, staging, production (schema ✓ 2026-12-25; functions, secrets, auth settings, PITR and real rates remain)
- [x] Migrations: foundation, identity, catalogue, content, commerce, carriers, platform
- [x] RLS policies + pgTAP tests for every table
- [ ] Auth: phone OTP (OD-1 provider), email ✓, Google; staff TOTP MFA ✓
- [x] `packages/core` (money, statuses, zod schemas), `packages/api`, `packages/design-tokens`
- [x] CI: lint, typecheck, tests, migration check

**Gate:** migrations and RLS tests pass in CI; staff sign in with MFA.

## Phase 1 · Catalogue and CMS
- [x] Console: products, variants, media upload, stock adjust, categories, brands, collections
- [x] Console CMS: home composer, banners (home hero), pages (blocks), announcements, FAQs, settings (contacts, refund threshold, Speedaf/EMS rates, Accra zone outline as corner points with a drawn preview; a drag-on-map editor waits for the map provider)
- [x] Preview (pages, on web; app preview links in Phase 3), scheduling, revisions, revalidation webhook
- [x] Web storefront: home, category, search, product, CMS pages; SEO metadata, sitemap

**Gate:** the content team runs the homepage and catalogue without engineers.

## Phase 2 · Checkout and delivery
- [x] Cart (local + synced to the account at sign-in), addresses with GhanaPost GPS and the phone's location (draggable map pin still to do: needs a map provider and key)
- [x] `delivery-options`, carrier adapter (Yango, Speedaf, EMS, stub), Accra zone, rate tables (Yango live mode untested until the business account exists)
- [x] `checkout-create`, Paystack initialize, `paystack-webhook`, `payments-reconcile` (scheduled by pg_cron)
- [x] Order tracking page (Realtime), receipts by push (`notify` scheduled); SMS waits for the gateway (AD-8)
- [x] Console order desk: statuses, To-book queue, waybill entry, refunds (request, approval above the threshold, `refund-process`)
- [x] `delivery-dispatch`, `delivery-sync` (scheduled)
- [x] Offline payments: MoMo or bank transfer, and pay on delivery in Accra (AD-27); off until an Admin sets them up in Settings → Payments

**Gate:** paid orders delivered end to end in staging and in a live pilot (Accra via Yango and at least one Speedaf and one EMS order).

## Phase 3 · Mobile app and launch
- [x] Expo app at parity with web: browse, cart, checkout, tracking, account (incl. delete account and children's age groups, on web too)
- [x] Push notifications (needs the EAS project ID), `toymigo://` deep links, preview links; universal links wait for the production domain and store credentials
- [ ] Load test checkout (`pnpm load`, run it against staging); DPC registration; privacy notice ✓ (placeholders to fill)
- [ ] App Store and Play Store submission (`eas.json` ready; needs `eas init` and store accounts)

**Gate:** store approval, load test passed, registration complete.

## Phase 4 · Growth
- [x] Promotions and coupons UI (discount shown at checkout before payment), reviews (verified buyers, console moderation), age-based recommendations (app home)
- [x] Loyalty v1 (AD-23): a personal thank-you code after each delivery, percent and validity set by Admins; points programme reviewed ~6 months after launch. Analytics dashboards (30-day sales, best sellers, courier mix)
- [ ] API booking for Speedaf and EMS when offered
- [x] Price-drop and back-in-stock alerts (AD-19)
- [x] Shopping assistant "Ask ToyMigo" on web and app (AD-24); live once an AI provider key is set (Anthropic, Gemini or OpenRouter), then run `pnpm eval:assistant`
- [x] Assistant on Telegram, with room for Messenger, Instagram and X (AD-25); live once the bot is set up (docs/assistant-channels.md)

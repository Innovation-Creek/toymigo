# Environments, CI/CD and NFRs

## Environments

| Env | Backend | Payments | Delivery |
| --- | --- | --- | --- |
| Local | `supabase start` | Paystack test keys | `CARRIER_MODE=stub` (fixed quotes, fake statuses) |
| Staging | Own Supabase project, seeded data | Paystack test keys | Stub by default; real Yango only for scheduled end-to-end tests |
| Production | Own Supabase project, PITR on | Paystack live keys | Yango live; Speedaf/EMS staff-booked |

## Pipeline

1. **Pull request:** lint, typecheck, unit tests, migrations on a fresh local DB, pgTAP (incl. RLS), Vercel previews for web and console.
2. **Merge to main:** migrations + Edge Functions → staging; mobile → EAS Update `staging` channel.
3. **Release tag:** manual approval → production migrations, functions, Vercel promote, EAS Update `production`. Store builds via EAS Build/Submit only when native code changes.

Migrations are forward-only and backward-compatible for one release.

## Proposed NFR targets (confirm before build)

| Area | Target | How |
| --- | --- | --- |
| Speed | Product list < 2.5 s on 4G | SSR, WebP via Storage transforms, paging |
| Data use | Home < 1 MB on first load | Per-device image sizes, lazy rails |
| Availability | 99.5% monthly for checkout | Managed Supabase/Vercel, webhook retries |
| Correctness | Zero oversold units; zero paid orders without a record | Reservations, webhook truth, reconciliation |
| Recovery | RPO 5 min, RTO 4 h | PITR + runbook |
| Accessibility | WCAG 2.2 AA web; screen-reader labels in app | Component defaults + review |
| App support | Android 9+, two latest iOS | Expo defaults |

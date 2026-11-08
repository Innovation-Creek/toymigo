# Security and access control

Every request reaches the database as a signed-in user or as anonymous, and RLS decides what each can see. The service-role key exists only inside Edge Functions.

## Access model

| Actor | Authenticates with | RLS allows |
| --- | --- | --- |
| Visitor | Anonymous (publishable key) | Read published products, collections, banners, pages, public settings, active carriers/rates/zones |
| Customer | Phone OTP, email or Google | Above + own profile, addresses, cart, wishlist, reviews (verified buyer); read own orders, payments, deliveries |
| Staff | Email + password, **TOTP MFA required** | Per role via `can('<role>')` = `has_role()` and `aal2` |
| Edge Functions | Service role (server only) | Orders, payments, stock, provider calls |

Customers can never write to `orders`, `payments`, `deliveries` or stock columns.

## RLS policy checklist (every new table)

- [ ] `alter table ... enable row level security;`
- [ ] Select policy for anon only if the data is public and published
- [ ] Customer policies use `auth.uid() = user_id` (or ownership through the parent order)
- [ ] Staff write policies use `public.can('<role>')`, never `is_staff()` alone
- [ ] pgTAP tests for anon, customer A vs customer B, staff without MFA, staff with MFA
- [ ] Audit trigger attached if staff can change it

## Payments and webhooks

- Card/MoMo details entered only on Paystack checkout.
- Paystack webhook: HMAC-SHA512 signature check, then API re-verify; amount, currency and reference must match.
- Idempotency through `webhook_events`.
- Carrier status is fetched from the carrier by ID; callback bodies are not trusted.

## Data protection

- Register with Ghana's Data Protection Commission under the Data Protection Act, 2012 (Act 843); privacy notice in both apps.
- Collect only what delivery and support need. No data about children beyond an optional age range for recommendations.
- Phone numbers and addresses are personal data: never log them in plain text in function logs; mask in Sentry.

## Operations

- Secrets in Supabase secrets and Vercel env; none in mobile or browser bundles (only the publishable key and URL).
- Rate limits on OTP and checkout; CAPTCHA on web sign-up.
- Audit triggers on prices, stock, content, orders, refunds, rates, zones, staff roles.
- Point-in-time recovery on production; restore test each quarter.
- Controls mapped to ISO/IEC 27001:2022 Annex A as the baseline.

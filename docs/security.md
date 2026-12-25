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

- Card/MoMo details of online payments entered only on Paystack checkout.
- Paystack webhook: HMAC-SHA512 signature check, then API re-verify; amount, currency and reference must match.
- Idempotency through `webhook_events`.
- Offline payments (AD-27): only an Admin with MFA confirms them, through `confirm_offline_payment()`; exact total, each transaction ID once, name recorded.
- Carrier status is fetched from the carrier by ID; callback bodies are not trusted.

## Data protection

- Register with Ghana's Data Protection Commission under the Data Protection Act, 2012 (Act 843); privacy notice in both apps.
- Collect only what delivery and support need. No data about children beyond an optional age range for recommendations.
- Phone numbers and addresses are personal data: never log them in plain text in function logs; mask in Sentry.
- Shopping assistant (AD-24): questions go to the configured AI provider (Anthropic by default; Google Gemini or OpenRouter if `ASSISTANT_PROVIDER` says so) to write answers; switching provider means updating the privacy notice; chats are not stored or logged. Its tools are read-only, and order lookups use the customer's own JWT so RLS limits them to their orders. Visitors are rate-limited by a daily hash of their address (Cloudflare's `cf-connecting-ip`, else the last `x-forwarded-for` hop; IPv6 by /64), never the raw address, and a shop-wide daily cap bounds total spend whatever the per-person limits. Confirm the header on staging with a forged `x-forwarded-for`. Provider keys live only in function secrets.
- Assistant in chat apps (AD-25): `assistant-webhook` accepts a delivery only with the app's shared secret or signature (Telegram: `X-Telegram-Bot-Api-Secret-Token`, compared in constant time), records it in `webhook_events` with no content so retries aren't answered twice, and treats the sender as a visitor. Conversations (last 20 messages, 7 days) live in `assistant_conversations`, RLS on with no policies, keyed by a hash of the chat id; neither message text nor chat ids are logged. The bot token is a function secret.

## Operations

- Secrets in Supabase secrets and Vercel env; none in mobile or browser bundles (only the publishable key and URL).
- Password reset (web and app): a one-time code by email, valid for 1 hour, entered with the new password (`packages/api/src/auth.ts`). The screens never say whether an address has an account. The hosted project's recovery email must use `supabase/templates/recovery.html`, or customers get a link instead of a code. Accounts with an authenticator app (staff) can't reset this way; an admin does it in the Supabase dashboard.
- Rate limits on OTP and checkout; CAPTCHA on web sign-up.
- Audit triggers on prices, stock, content, orders, refunds, rates, zones, staff roles.
- Point-in-time recovery on production; restore test each quarter.
- Controls mapped to ISO/IEC 27001:2022 Annex A as the baseline.

# Decisions

Add new decisions at the bottom of the relevant table. When an open decision is settled, move it to "Made" with the date and who decided.

## Made

| # | Decision | Why | Alternative set aside |
| --- | --- | --- | --- |
| AD-1 | Supabase is the only backend | One DB, auth, storage; small team | NestJS/Node API on a VM |
| AD-2 | CMS built into the staff console on the same DB | Shared auth, RLS, deploy | Headless CMS (Strapi, Payload, Sanity) |
| AD-3 | Monorepo: Expo, Next.js storefront, Next.js console, shared packages | Shared types and rules | Separate repos |
| AD-4 | Server sets prices, totals, stock | Tamper-proof, no overselling | Client-computed totals |
| AD-5 | Paystack webhook is the source of truth for paid | Callbacks can be lost or faked | Mark paid on client callback |
| AD-6 | One carrier per order by address: Yango in Accra; customer picks Speedaf Ghana or Ghana Post EMS elsewhere; nothing booked before payment | Same-day in Accra, nationwide reach, one adapter | One carrier for all of Ghana |
| AD-7 | Money as integer pesewas | No rounding; matches Paystack | Decimal cedis |
| AD-8 | OD-1 settled: SMS via a Ghana gateway through the auth SMS hook (provider still to pick; phone OTP off until then, email login meanwhile) | Approved as recommended, 2026-11-07 | Supabase-bundled provider |
| AD-9 | OD-2 settled: Yango booked when staff mark the order packed (`delivery-dispatch`) | Approved as recommended, 2026-11-07 | Book on payment |
| AD-10 | OD-3 settled: box size/weight per variant; vehicle class from the largest item | Approved as recommended, 2026-11-07 | Fixed vehicle class |
| AD-11 | OD-4 settled: drawn Accra polygon; no Yango offer or no map pin → Speedaf/EMS | Approved as recommended, 2026-11-07 | Whole Greater Accra Region |
| AD-12 | OD-5 settled: Paystack fees absorbed; review after 3 months | Approved as recommended, 2026-11-07 | Pass fees to customer |
| AD-13 | OD-6 settled: no pay on delivery in v1 (replaced by AD-27) | Approved as recommended, 2026-11-07 | Offer POD |
| AD-14 | OD-8 settled: launch with staff booking for Speedaf/EMS; request APIs | Approved as recommended, 2026-11-07 | Wait for APIs |
| AD-15 | OD-9 settled for v1: staff update Speedaf/EMS progress; aggregator later | Recommended aggregator deferred until accounts exist, 2026-11-07 | Aggregator from day one |
| AD-16 | OD-10 settled: carriers hidden past their size/weight limits; none left → staff quote | Approved as recommended, 2026-11-07 | Freight by default |
| AD-17 | Mobile app uses the design canvas's five tabs (Home, Search, Wishlist, Cart, Profile) | Matches the approved design, 2026-11-07 | Four tabs in apps/mobile/CLAUDE.md |
| AD-18 | In-app Notifications screen reads `notifications` rows (`read_at` for read state) | One table for queue + inbox, 2026-11-07 | Separate inbox table |
| AD-19 | OD-11 settled: price-drop and back-in-stock alerts in Phase 4, one-shot rows in `product_alerts` | Approved as recommended (session pre-approval), 2026-12-17 | Drop alerts |
| AD-20 | OD-12 settled: no gift reminder in v1 (no birthdays stored) | Approved as recommended (session pre-approval), 2026-12-17 | Month only, or a consent flow |
| AD-21 | OD-13 settled: same-day Yango only in v1; no scheduled delivery | Approved as recommended (session pre-approval), 2026-12-17 | Scheduled Yango delivery |
| AD-22 | OD-7 settled: damage/wrong/missing reported within 48 h and faults within 30 days, ToyMigo pays return and refunds in full (or replaces); change of mind within 7 days if unused and boxed, customer pays return, delivery fee not refunded; "Final sale" items excluded from change of mind; refunds to the original payment method within 5 working days of the item arriving. Copy in [`returns-policy.md`](returns-policy.md); confirm the change-of-mind terms against Act 772 with a lawyer | Approved as recommended, 2026-12-20 | Free change-of-mind returns; 14-day window |
| AD-23 | OD-14 settled: no points programme in v1. Each delivered order earns a personal, single-use thank-you code (5% off for 6 months by default; Admins change both, or switch it off with 0%, in Settings → Site & delivery). Revisit points about 6 months after launch if more than ~20% of customers order again | Approved as recommended, 2026-12-20 | Points programme from launch |
| AD-24 | Shopping assistant "Ask ToyMigo" on web and app: Claude Haiku 5.5 by default; `ASSISTANT_PROVIDER` switches to Google Gemini, OpenRouter or any OpenAI-compatible API, and `ASSISTANT_MODEL` picks the model (owner request, 2026-12-20). Runs through the `assistant-chat` Edge Function with read-only tools (catalogue, delivery rates, the caller's own orders via RLS) and the published policies/FAQs in a cached prompt. Open to visitors; order questions need sign-in. Chats are not stored; a daily per-person message limit (`ASSISTANT_DAILY_LIMIT`, default 40) and a shop-wide daily cap (`ASSISTANT_DAILY_CAP`, default 3000) that bounds API spend. It cannot change orders, refund, discount or take payment; it hands those to phone/WhatsApp. Evals: `pnpm eval:assistant` | Approved by the owner, 2026-12-20 | Sonnet 5.5 (higher quality, ~20× the cost); storing chats for review; staff-only assistant |
| AD-25 | The shopping assistant also answers in chat apps, starting with a Telegram bot, through one `assistant-webhook/<channel>` Edge Function with an adapter per app (`_shared/assistant/channels/`), so Facebook Messenger, Instagram and X are one adapter each later (docs/assistant-channels.md). Chat-app customers are visitors (no order lookups). Because chat apps send one message at a time, the server keeps each chat's last 20 messages for 7 days (`assistant_conversations`, keyed by a hash of the chat id; `/new` clears it; a daily job deletes old ones). Deliveries are idempotent via `webhook_events`; the same daily limits and cap apply | Approved by the owner, 2026-12-20 (7-day memory chosen) | No memory (follow-ups fail); 1-hour memory; linking a Telegram account to a ToyMigo account for order lookups |
| AD-26 | WhatsApp order updates through Meta's Cloud API: approved utility templates (order number as the only variable) for paid, out for delivery, delivered and refunded. Opt-in per order at checkout (`orders.whatsapp_opt_in`, off by default, sent to the delivery phone); Admins switch it on, set the phone number ID, language and template names, and send a test in Settings → WhatsApp. The access token stays a function secret (`WHATSAPP_ACCESS_TOKEN`), not a console setting. One-way: no replies, no delivery receipts | Requested by the owner, 2026-12-25 | Customer-level opt-in; token entered in the console; a messaging provider such as Twilio |
| AD-27 | Offline payments, replacing AD-13: MoMo or bank transfer before sending (stock held for a set number of hours, 24 by default), and MoMo at the door in the Accra zone up to a set amount. Off until an Admin sets them up in Settings → Payments. Only an Admin with MFA confirms the money (`confirm_offline_payment()`: exact total, transaction ID used once, name recorded). Pay-on-delivery orders go straight to `packing` and keep their stock reserved until paid. One unpaid offline order per customer. Refunds are sent by hand and recorded | Owner's choices, 2026-12-25 | Couriers collecting cash; own drivers; all of Ghana; support or fulfilment confirming |
| AD-28 | Paystack options in the console: Admins switch online payment on or off, choose Mobile Money and/or card, and check the connection and mode in Settings → Payments. The secret key stays a function secret (`PAYSTACK_SECRET_KEY`), like the WhatsApp token | Owner's choice, 2026-12-25 | Entering the secret key in the console, stored encrypted; on/off and methods with no connection check |

## Open

None at the moment. Add new ones here as `| OD-x | Decision needed | Options | Recommendation |`.

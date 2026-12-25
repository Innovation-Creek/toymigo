# Payments (Paystack)

An online order counts as paid **only** after Paystack's signed webhook is verified and the transaction is re-verified with Paystack's API. An offline order (below) is paid only when an Admin confirms it.

## Checkout and payment flow

```mermaid
sequenceDiagram
  participant App as Apps
  participant Fn as Edge Functions
  participant DB as Postgres
  participant PS as Paystack
  participant Car as Carrier

  App->>Fn: 1. start checkout (variant IDs, qty, address, carrier)
  Fn->>Car: 2. delivery quote (Yango check-price / rate table)
  Fn->>DB: 3. create_order: reserve stock, order = pending_payment
  Fn->>PS: 4. initialize (amount in pesewas, GHS, reference)
  Fn-->>App: 5. authorization_url
  App->>PS: 6. customer pays (MoMo or card)
  PS->>Fn: 7. charge.success webhook (signed)
  Fn->>PS: 8. verify transaction
  Fn->>DB: 9. mark_order_paid: commit stock, order = paid
  DB-->>App: 10. Realtime: paid
```

- Mobile opens Paystack's checkout in an in-app browser (`expo-web-browser`, `openAuthSessionAsync`) with the deep link `toymigo://checkout/complete`. Web redirects and returns to `/checkout/complete`.
- The return page only **shows** status (subscribed via Realtime); it never sets it.
- Promo codes: checkout previews the discount with `promo_discount()` before payment; `create_order` applies the same rule (`promo_terms()`) to server prices, so the preview never decides the amount charged.
- Thank-you codes (AD-23): when an order becomes `delivered`, `issue_thank_you_code()` creates a single-use percent code tied to that customer (`promotions.user_id`, one per order via `source_order_id`) and queues a push with the code. `promo_terms()` only accepts a personal code from its owner. Percent and months live in `site_settings` (`thank_you_percent`, `thank_you_valid_months`); 0% switches it off.
- Reference format: `<order number>-<random suffix>`; stored in `payments.reference` (unique).

## Webhook handling (`paystack-webhook`)

1. Read the raw body; compute HMAC-SHA512 with `PAYSTACK_SECRET_KEY`; compare to `x-paystack-signature` in constant time. Reject on mismatch (401).
2. Insert into `webhook_events (provider='paystack', event_id)`. If already processed → return 200 and stop.
3. For `charge.success`: call `GET /transaction/verify/:reference`; require `status = success`, amount = order total in pesewas, currency = `GHS`.
4. Call `mark_order_paid`. Mismatch → order `on_hold`, staff alerted.
5. Mark the event processed. On processing error return 500 so Paystack retries; the stored event is reprocessed.
6. Enqueue receipt notifications (SMS + push).

## Paystack settings (AD-28)

- Admins switch online payment on or off and choose the channels (`mobile_money`, `card`) in Settings → Payments: `site_settings.paystack`, public so checkout can show them. No row means on, with both.
- `checkout-create` enforces it: when off it refuses `paystack` with `method_unavailable` before creating an order. Payments already started still complete, and the webhook, reconcile job and refunds don't look at the setting.
- The mode and key stay function secrets. Change the key with `supabase secrets set PAYSTACK_SECRET_KEY=...`; payments and refunds started with the old account can't be verified with a key from another one.
- `paystack-test` (Admin with MFA) reports demo, test or live mode and whether Paystack accepts the key. It never returns the key or the balance.

## Offline payments (AD-27)

`checkout-create` takes `paymentMethod`: `paystack` (default), `transfer` or `on_delivery`. The offline ones go through `create_offline_order()`, which wraps `create_order()` and checks `site_settings.offline_payments`; no Paystack call is made.

| | `transfer` | `on_delivery` |
| --- | --- | --- |
| Offered | Everywhere | Accra zone (Yango), up to `maxOnDeliveryPesewas` |
| Starts as | `pending_payment`, stock reserved for `holdHours` | `packing`, stock reserved until paid, delivery row created |
| Confirming | `mark_order_paid()` → `paid` | Sets `paid_at` and records the sale; status unchanged |
| Not paid | Expires like any unpaid order; a late payment can still be confirmed | Staff cancel it; the reservation is released |

- `confirm_offline_payment()` needs `can('admin')`, the exact total and a transaction ID never used before; it writes a `payments` row (`OFFLINE-<id>`, `confirmed_by`).
- `paid_at`, not the status, says whether an offline order is paid.
- Refunds follow the same request and approval steps, but `refund-process` skips them: an Admin sends the money and records it with `resolve_refund()`.

## Refunds

1. Support (with MFA) requests a refund on the order page. A trigger caps it at the payment amount minus refunds not rejected or failed, and only for `on_hold`, `paid`, `delivery_failed`, `delivered` or `cancelled` orders.
2. While the order's refunds add up to no more than `site_settings.refund_approval_threshold_pesewas`, a request is approved at once; past it (counting earlier refunds, so splitting doesn't help) an Admin approves or rejects it. Staff refunding their own order always need an Admin.
3. `refund-process` (called by the console on approval, and by pg_cron each minute) claims each approved refund, calls Paystack `POST /refund`, and then polls `GET /refund/:id` until it is `processed` or `failed`. Refund webhooks are not needed: status is always re-read from Paystack.
4. A definite Paystack rejection marks the refund `failed` (staff can request again). A timeout or unreadable answer leaves it `processing`, so money is never sent twice. After 30 minutes the order page shows an Admin "It was refunded" / "It failed" buttons (`resolve_refund()`) to record what the Paystack dashboard shows.
5. Once refunds that are not rejected or failed cover the whole payment, the order can no longer be packed or shipped (`block_shipping_refunded` trigger). Partial refunds still ship.
5. When processed refunds cover the whole payment the order becomes `refunded`, which queues the customer's "Refund sent" notification. Partial refunds leave the order status alone.

## Reconciliation (`payments-reconcile`, every 10 minutes)

- Verify every `pending_payment` order older than 10 minutes that has an initialized payment; mark paid if Paystack says success.
- Call `release_expired_reservations()` for orders past their 30-minute window.
- A late success on an expired order: mark paid if stock is still available, otherwise `on_hold` for staff.

## Failure cases

| Situation | Behaviour |
| --- | --- |
| Customer abandons payment | Reservation expires at 30 min; stock returns; `payment_failed` |
| Webhook late or lost | Reconciliation job catches it |
| Duplicate webhook | No-op via `webhook_events` |
| Amount mismatch | `on_hold`, staff alerted, no stock committed |
| Refund approved | `refund-process` calls the Paystack refund API; status polled until settled |

## Notes

- Card and MoMo details never touch ToyMigo apps (Paystack checkout) → minimal PCI DSS scope.
- Paystack fees absorbed at launch (OD-5). Pay on delivery: AD-27.
- Test keys in local and staging; live keys only in production.

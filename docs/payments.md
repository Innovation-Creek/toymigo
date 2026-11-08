# Payments (Paystack)

An order counts as paid **only** after Paystack's signed webhook is verified and the transaction is re-verified with Paystack's API.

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
- Reference format: `<order number>-<random suffix>`; stored in `payments.reference` (unique).

## Webhook handling (`paystack-webhook`)

1. Read the raw body; compute HMAC-SHA512 with `PAYSTACK_SECRET_KEY`; compare to `x-paystack-signature` in constant time. Reject on mismatch (401).
2. Insert into `webhook_events (provider='paystack', event_id)`. If already processed → return 200 and stop.
3. For `charge.success`: call `GET /transaction/verify/:reference`; require `status = success`, amount = order total in pesewas, currency = `GHS`.
4. Call `mark_order_paid`. Mismatch → order `on_hold`, staff alerted.
5. Mark the event processed. On processing error return 500 so Paystack retries; the stored event is reprocessed.
6. Enqueue receipt notifications (SMS + push).

Also handle `refund.processed` / `refund.failed` to update `refunds` and `payments`.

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
| Refund approved | Paystack refund API from a function; records updated |

## Notes

- Card and MoMo details never touch ToyMigo apps (Paystack checkout) → minimal PCI DSS scope.
- Paystack fees absorbed at launch (OD-5). No pay-on-delivery in v1 (OD-6).
- Test keys in local and staging; live keys only in production.

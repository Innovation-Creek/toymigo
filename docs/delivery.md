# Delivery

Every order ships with exactly **one** carrier, chosen from the delivery address:

- **Inside the Accra zone → Yango**, automatically. No choice shown.
- **Outside the Accra zone → the customer picks Speedaf Ghana or Ghana Post EMS** at checkout.

```mermaid
flowchart LR
  A["Delivery address<br/>map pin + GhanaPost GPS code"] --> Z{"Inside the<br/>Accra zone?"}
  Z -- yes --> Y["Yango<br/>live quote; booked by API when packed"]
  Z -- no --> P["Customer picks a carrier<br/>fee + estimated days shown"]
  Y -. "Yango has no offer" .-> P
  P --> S["Speedaf Ghana<br/>rate-table fee, staff-booked"]
  P --> E["Ghana Post EMS<br/>rate-table fee, staff-booked"]
```

## Carriers

| Carrier | Serves | Chosen | Fee | Booking | Tracking |
| --- | --- | --- | --- | --- | --- |
| Yango | Accra zone | Automatic | Live quote, Yango check-price API | Automatic by API when staff mark the order packed | Claim status + ETA by claim ID |
| Speedaf Ghana | Outside Accra zone | Customer | `carrier_rates` (region × weight band) | Staff hand over, enter waybill | By waybill (OD-9 tracking source) |
| Ghana Post EMS | Outside Accra zone | Customer | `carrier_rates` (region × weight band) | Staff lodge at EMS or book pickup, enter tracking number | By tracking number (OD-9) |

Speedaf Ghana and Ghana Post EMS don't appear to publish self-service booking APIs (tracking is available through aggregators). v1 books them through staff; rates and tracking are automated. Confirm API access with each carrier (OD-8).

## How the zone is decided

- Each address stores a map pin and a GhanaPost GPS code. The pin is tested against the active Accra polygon in `delivery_zones` (admins edit it in the console under Settings → Accra zone, as corner points pasted from Google Maps, with a drawn preview; dragging it on a map waits for the map provider decision).
- Inside the zone: call Yango check-price. If Yango returns no offer, show the Speedaf/EMS options with a note (OD-4).
- No pin: decide by region; anything outside Greater Accra Region → Speedaf/EMS.
- An item over a carrier's size or weight limit hides that carrier. If none fits, route the order to staff for a custom quote (OD-10).

## Carrier adapter

All carriers sit behind one interface in `supabase/functions/_shared/carriers/`. Checkout, the console and apps never call a carrier directly.

```ts
export interface CarrierAdapter {
  code: 'yango' | 'speedaf' | 'ghana_post_ems';
  bookingMode: 'api' | 'staff';
  quote(input: QuoteInput): Promise<Quote | null>;          // null = can't serve
  book(delivery: DeliveryContext): Promise<BookingResult>;  // staff mode → awaiting_booking
  track(delivery: DeliveryRecord): Promise<TrackingUpdate | null>;
  cancel(delivery: DeliveryRecord): Promise<CancelResult>;
}
```

| Operation | Yango | Speedaf | Ghana Post EMS |
| --- | --- | --- | --- |
| `quote()` | `POST /b2b/cargo/integration/v2/check-price` | Rate table | Rate table |
| `book()` | `claims/create` then `claims/accept` | Creates staff task | Creates staff task |
| `track()` | `claims/info` | Tracking source (OD-9) | Tracking source (OD-9) |
| `cancel()` | Cancel API after checking cancel terms | Staff task | Staff task |

Moving Speedaf or EMS to API booking later changes only that adapter.

### Yango integration notes

- Host: `https://b2b.delivery.yango.tech`, header `Authorization: Bearer <YANGO_API_TOKEN>`.
- Flow: create claim (with `request_id` for idempotency) → estimation → accept → track.
- **No documented sandbox** for express claims: accepted claims order real couriers. Local and staging use a **stub adapter** (`CARRIER_MODE=stub`). Confirm with the Yango account manager.
- Status comes from `claims/info` by claim ID (callback triggers a fetch; pg_cron poll as fallback). A callback body is never trusted on its own.
- Vehicle class for large ride-ons is chosen from the largest item's box size and weight (OD-3).

## Customer experience

- **Accra:** one line at checkout — "Yango same-day delivery" with the quoted fee. After dispatch: live courier status, name, phone and ETA.
- **Outside Accra:** two cards (Speedaf, Ghana Post EMS) each with fee and estimated days; customer must pick one before paying. After dispatch: status timeline, waybill number, link to the carrier's tracking page.

## Staff workflow for Speedaf and EMS

1. Paid order appears in the console's **To book** queue, grouped by carrier.
2. Staff pack, weigh and print a packing slip.
3. Staff hand over (branch drop-off, EMS counter or pickup) and enter waybill number + actual cost (`record_waybill`).
4. Customer gets SMS + push with waybill and tracking link; status sync starts.
5. Weekly check compares carrier invoices with recorded `actual_cost_pesewas`.

## Delivery statuses

`pending` → `awaiting_booking` (staff carriers) → `booked` → `picked_up` → `in_transit` → `delivered`, with `failed`, `cancelled`, `returned` as exits. When a delivery reaches `picked_up`/`in_transit` the order moves to `out_for_delivery`; `delivered` closes the order.

## Open questions

OD-2 when Yango is booked · OD-3 vehicle class · OD-4 Accra boundary and no-offer fallback · OD-8 Speedaf/EMS accounts and APIs · OD-9 tracking source · OD-10 oversized items outside Accra. See [`decisions.md`](decisions.md).

// Yango B2B delivery API (docs/delivery.md). No sandbox: accepted claims order real couriers,
// so local/staging use the stub adapter (CARRIER_MODE=stub).
// shortcut: request/response fields follow the public B2B docs but are not verified against a
// live account; check them with the Yango account manager before CARRIER_MODE=live.
import type { CarrierAdapter, DeliveryContext, QuoteInput, TrackingUpdate } from './types.ts';

const HOST = 'https://b2b.delivery.yango.tech';

async function call(path: string, body: unknown, query = ''): Promise<Record<string, unknown>> {
  const token = Deno.env.get('YANGO_API_TOKEN');
  if (!token) throw new Error('Missing env YANGO_API_TOKEN');
  const res = await fetch(`${HOST}${path}${query}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'Accept-Language': 'en' },
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`yango ${path} failed: ${res.status}`);
  return await res.json();
}

const STATUS: Record<string, TrackingUpdate['status']> = {
  performer_found: 'booked', pickup_arrived: 'booked', pickuped: 'picked_up', delivery_arrived: 'in_transit',
  delivered: 'delivered', delivered_finish: 'delivered', failed: 'failed', cancelled: 'cancelled',
  cancelled_by_taxi: 'failed', returned: 'failed', returned_finish: 'failed',
};

// OD-3: vehicle class from the largest item.
const vehicleFor = (longestSideCm: number, weightG: number) =>
  longestSideCm > 100 || weightG > 20000 ? 'cargo' : 'express';

export function yangoAdapter(pickup: { lat: number; lng: number }): CarrierAdapter {
  return {
    code: 'yango',
    bookingMode: 'api',
    async quote(input: QuoteInput) {
      const body = await call('/b2b/cargo/integration/v2/check-price', {
        route_points: [{ coordinates: [input.pickup.lng, input.pickup.lat] }, { coordinates: [input.dropoff.lng, input.dropoff.lat] }],
        requirements: { taxi_class: vehicleFor(input.longestSideCm, input.weightG) },
      });
      const price = Number(body.price);
      if (!Number.isFinite(price)) return null;
      return { feePesewas: Math.round(price * 100), estimate: 'Today' };
    },
    async book(d: DeliveryContext) {
      if (!d.dropoff) throw new Error('yango booking needs a map pin');
      const created = await call('/b2b/cargo/integration/v2/claims/create', {
        items: [{ title: `ToyMigo ${d.orderNumber}`, quantity: 1, weight: d.weightG / 1000, pickup_point: 1, droppof_point: 2 }],
        route_points: [
          { point_id: 1, visit_order: 1, type: 'source', address: { coordinates: [pickup.lng, pickup.lat] } },
          { point_id: 2, visit_order: 2, type: 'destination', address: { coordinates: [d.dropoff.lng, d.dropoff.lat], fullname: d.address },
            contact: { name: d.recipientName, phone: d.recipientPhone } },
        ],
        client_requirements: { taxi_class: vehicleFor(d.longestSideCm, d.weightG) },
      }, `?request_id=${d.deliveryId}`);
      const claimId = String(created.id);
      await call('/b2b/cargo/integration/v2/claims/accept', { version: 1 }, `?claim_id=${claimId}`);
      return { status: 'booked', externalId: claimId };
    },
    async track(d) {
      if (!d.externalId) return null;
      const info = await call('/b2b/cargo/integration/v2/claims/info', {}, `?claim_id=${d.externalId}`);
      const status = STATUS[String(info.status)];
      if (!status) return null;
      const performer = (info.performer_info ?? {}) as Record<string, string>;
      return { status, courierName: performer.courier_name, vehicle: performer.car_model, eta: undefined };
    },
    async cancel(d) {
      if (!d.externalId) return { cancelled: true };
      await call('/b2b/cargo/integration/v2/claims/cancel', { cancel_state: 'free', version: 1 }, `?claim_id=${d.externalId}`);
      return { cancelled: true };
    },
  };
}

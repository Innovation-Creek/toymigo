// Console (fulfilment, MFA): book the order's carrier once it is packed (OD-2).
// Yango → API booking; Speedaf/EMS → stays in the staff To-book queue.
import { z } from 'zod';
import { carrierAdapter } from '../_shared/carriers/index.ts';
import { handler, HttpError, json, parseBody } from '../_shared/http.ts';
import { adminClient, requireStaff } from '../_shared/supabase.ts';

const schema = z.object({ orderId: z.guid() });

Deno.serve(handler(async (req) => {
  const { user } = await requireStaff(req, 'fulfilment');
  const { orderId } = await parseBody(req, schema);
  const admin = adminClient();

  const { data: order } = await admin.from('orders')
    .select('id, number, status, shipping_address, deliveries(id, carrier_code, status), order_items(quantity, product_variants(weight_grams, length_cm, width_cm, height_cm))')
    .eq('id', orderId).single();
  if (!order) throw new HttpError(404, 'order_not_found', 'Order not found.');
  const delivery = Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries;
  if (!delivery) throw new HttpError(409, 'no_delivery', 'This order has no delivery yet.');
  if (order.status !== 'ready_for_dispatch') throw new HttpError(409, 'not_ready', 'Mark the order packed and ready first.');
  if (delivery.status !== 'pending') throw new HttpError(409, 'already_booked', 'This delivery is already booked.');

  const addr = order.shipping_address as Record<string, string | number | null>;
  let weightG = 0, longest = 0;
  for (const item of order.order_items as { quantity: number; product_variants: Record<string, number | null> }[]) {
    const v = item.product_variants;
    weightG += (v.weight_grams ?? 0) * item.quantity;
    longest = Math.max(longest, v.length_cm ?? 0, v.width_cm ?? 0, v.height_cm ?? 0);
  }
  const result = await carrierAdapter(delivery.carrier_code).book({
    deliveryId: delivery.id, orderNumber: order.number,
    recipientName: String(addr.recipient_name), recipientPhone: String(addr.recipient_phone),
    address: [addr.line1, addr.landmark, addr.city].filter(Boolean).join(', '),
    dropoff: addr.lat !== null && addr.lng !== null ? { lat: Number(addr.lat), lng: Number(addr.lng) } : null,
    weightG, longestSideCm: longest,
  });

  if (result.status === 'booked') {
    await admin.from('deliveries').update({
      status: 'booked', external_id: result.externalId, courier_name: result.courierName ?? null,
      courier_phone: result.courierPhone ?? null, vehicle: result.vehicle ?? null, eta: result.eta ?? null,
      booked_by: user.id, booked_at: new Date().toISOString(),
    }).eq('id', delivery.id);
  } else {
    await admin.from('deliveries').update({ status: 'awaiting_booking' }).eq('id', delivery.id);
  }
  return json({ deliveryId: delivery.id, status: result.status });
}));

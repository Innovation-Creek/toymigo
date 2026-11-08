// Customer apps: carrier options + fees for a cart and one of the caller's addresses.
import { deliveryOptionsRequestSchema } from '@toymigo/core';
import { computeDeliveryOptions } from '../_shared/delivery.ts';
import { handler, json, parseBody } from '../_shared/http.ts';
import { adminClient, requireUser } from '../_shared/supabase.ts';

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req);
  const body = await parseBody(req, deliveryOptionsRequestSchema);
  return json(await computeDeliveryOptions(adminClient(), user.id, body.items, body.addressId));
}));

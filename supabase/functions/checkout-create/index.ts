// Customer apps: price the cart server-side, reserve stock, create the order and start a
// Paystack transaction, or none for offline payments (AD-27). The client sends only IDs, quantities, address, carrier and promo.
import { checkoutCreateRequestSchema, paystackFrom, type CheckoutCreateResponse } from '@toymigo/core';
import { computeDeliveryOptions } from '../_shared/delivery.ts';
import { handler, HttpError, isAllowedReturnUrl, json, parseBody } from '../_shared/http.ts';
import { initializeTransaction, newReference } from '../_shared/paystack.ts';
import { adminClient, requireUser } from '../_shared/supabase.ts';

const ORDER_ERRORS: Record<string, [number, string]> = {
  insufficient_stock: [409, 'Sorry, one of the items just sold out. Please update your cart.'],
  variant_unavailable: [409, 'One of the items is no longer available.'],
  invalid_promo: [400, 'That promo code is not valid.'],
  address_not_found: [404, 'We could not find that address.'],
  invalid_items: [400, 'Your cart has invalid items.'],
  method_unavailable: [400, 'That way to pay is not available for this order. Please choose another.'],
  over_delivery_limit: [400, 'This order is too large for pay on delivery. Please choose another way to pay.'],
  open_offline_order: [409, 'You already have an order waiting for payment. Please pay for it first, or pay for this one online.'],
};

function allowedReturnUrl(url: string | undefined): string {
  const fallback = `${Deno.env.get('PUBLIC_SITE_URL') ?? 'http://localhost:3000'}/checkout/complete`;
  return url && isAllowedReturnUrl(url) ? url : fallback;
}

Deno.serve(handler(async (req) => {
  const { user } = await requireUser(req);
  const body = await parseBody(req, checkoutCreateRequestSchema);
  const admin = adminClient();

  const delivery = await computeDeliveryOptions(admin, user.id, body.items, body.addressId);
  const option = delivery.options.find((o) => o.carrierCode === body.carrierCode);
  if (!option) throw new HttpError(400, 'carrier_not_available', 'That delivery option is not available for this address.');

  const method = body.paymentMethod ?? 'paystack';
  const { data: setting, error: settingError } = await admin.from('site_settings').select('value').eq('key', 'paystack').maybeSingle();
  if (settingError) throw settingError;
  const paystack = paystackFrom({ paystack: setting?.value });
  if (method === 'paystack' && !paystack.enabled) {
    const [status, message] = ORDER_ERRORS.method_unavailable;
    throw new HttpError(status, 'method_unavailable', message);
  }
  const args = {
    p_user_id: user.id,
    p_items: body.items.map((i) => ({ variant_id: i.variantId, quantity: i.quantity })),
    p_address_id: body.addressId,
    p_carrier_code: body.carrierCode,
    p_delivery_fee_pesewas: option.feePesewas,
    p_promo_code: body.promoCode ?? null,
    p_channel: body.channel,
  };
  const { data: order, error } = method === 'paystack'
    ? await admin.rpc('create_order', args)
    : await admin.rpc('create_offline_order', { ...args, p_method: method });
  if (error) {
    const known = ORDER_ERRORS[error.message];
    if (known) throw new HttpError(known[0], error.message, known[1]);
    throw error;
  }
  if (body.whatsappUpdates) {
    const { error: optInError } = await admin.from('orders').update({ whatsapp_opt_in: true }).eq('id', order.id);
    // The order matters more than its updates: carry on without them.
    if (optInError) console.error('whatsapp opt-in not saved', order.number, optInError.message);
  }

  if (method !== 'paystack') {
    const offline: CheckoutCreateResponse = {
      orderId: order.id, orderNumber: order.number, totalPesewas: order.total_pesewas, authorizationUrl: null, reference: null,
    };
    return json(offline, 201);
  }

  const reference = newReference(order.number);
  const { data: profile } = await admin.from('profiles').select('email').eq('id', user.id).single();
  // Paystack needs an email; phone-only customers get a non-routable placeholder.
  const email = profile?.email ?? user.email ?? `${user.id}@customers.toymigo.invalid`;
  const returnUrl = allowedReturnUrl(body.returnUrl);
  const callbackUrl = `${returnUrl}${returnUrl.includes('?') ? '&' : '?'}order=${order.id}`;

  const { error: payErr } = await admin.from('payments').insert({
    order_id: order.id, reference, amount_pesewas: order.total_pesewas, status: 'initialized',
  });
  if (payErr) throw payErr;
  const { authorizationUrl } = await initializeTransaction({
    email, amountPesewas: order.total_pesewas, reference, callbackUrl, orderId: order.id, channels: paystack.channels,
  });
  await admin.from('payments').update({ authorization_url: authorizationUrl }).eq('reference', reference);

  const response: CheckoutCreateResponse = {
    orderId: order.id, orderNumber: order.number, totalPesewas: order.total_pesewas, authorizationUrl, reference,
  };
  return json(response, 201);
}));

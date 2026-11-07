// Server-side delivery options for a cart + address. Used by delivery-options (to show) and
// checkout-create (to price), so the fee the customer pays is always recomputed here.
import type { SupabaseClient } from '@supabase/supabase-js';
import { CARRIER_LABELS, deliveryOptions, parcelFor, type CarrierRate, type DeliveryOptionsResponse, type GeoPolygon } from '@toymigo/core';
import { carrierAdapter, pickupPoint } from './carriers/index.ts';
import { HttpError } from './http.ts';

export async function computeDeliveryOptions(
  admin: SupabaseClient, userId: string, items: { variantId: string; quantity: number }[], addressId: string,
): Promise<DeliveryOptionsResponse> {
  const { data: address } = await admin.from('addresses')
    .select('region, lat, lng').eq('id', addressId).eq('user_id', userId).is('archived_at', null).maybeSingle();
  if (!address) throw new HttpError(404, 'address_not_found', 'We could not find that address.');

  const { data: variants, error: vErr } = await admin.from('product_variants')
    .select('id, weight_grams, length_cm, width_cm, height_cm').in('id', items.map((i) => i.variantId));
  if (vErr) throw vErr;
  if (!variants || variants.length !== new Set(items.map((i) => i.variantId)).size) {
    throw new HttpError(400, 'variant_unavailable', 'One of the items is no longer available.');
  }
  const parcel = parcelFor(items.map((i) => {
    const v = variants.find((x) => x.id === i.variantId);
    if (!v) throw new HttpError(400, 'variant_unavailable', 'One of the items is no longer available.');
    return { quantity: i.quantity, weightG: v.weight_grams, lengthCm: v.length_cm, widthCm: v.width_cm, heightCm: v.height_cm };
  }));

  const [{ data: zones }, { data: rates }] = await Promise.all([
    admin.from('delivery_zones').select('polygon').eq('is_active', true).eq('carrier_code', 'yango'),
    admin.from('carrier_rates').select('*').eq('region', address.region),
  ]);
  const lat = address.lat === null ? null : Number(address.lat);
  const lng = address.lng === null ? null : Number(address.lng);
  const regionRates = (rates ?? []).map((r): CarrierRate => ({
    carrierCode: r.carrier_code, region: r.region, minWeightG: r.min_weight_g, maxWeightG: r.max_weight_g,
    maxLongestSideCm: r.max_longest_side_cm, feePesewas: Number(r.fee_pesewas), estDaysMin: r.est_days_min, estDaysMax: r.est_days_max,
  }));
  const choice = deliveryOptions({
    address: { region: address.region, lat, lng },
    zones: (zones ?? []).map((z) => z.polygon as GeoPolygon),
    rates: regionRates,
    parcel,
  });
  if (choice.zone === 'outside') return toResponse(choice.quotes);

  if (lat !== null && lng !== null) {
    const quote = await carrierAdapter('yango').quote({ pickup: pickupPoint(), dropoff: { lat, lng }, ...parcel }).catch(() => null);
    if (quote) {
      return { zone: 'accra', staffQuoteNeeded: false,
        options: [{ carrierCode: 'yango', label: CARRIER_LABELS.yango, feePesewas: quote.feePesewas, estimate: quote.estimate }] };
    }
  }
  // OD-4: no pin to book Yango, or Yango has no offer → fall back to the nationwide carriers.
  const fallback = deliveryOptions({ address: { region: address.region, lat: 0, lng: 0 }, zones: [], rates: regionRates, parcel });
  return toResponse(fallback.zone === 'outside' ? fallback.quotes : []);
}

function toResponse(quotes: { carrierCode: 'yango' | 'speedaf' | 'ghana_post_ems'; feePesewas: number; estDaysMin: number; estDaysMax: number }[]): DeliveryOptionsResponse {
  return {
    zone: 'outside',
    staffQuoteNeeded: quotes.length === 0,
    options: quotes.map((q) => ({
      carrierCode: q.carrierCode, label: CARRIER_LABELS[q.carrierCode], feePesewas: q.feePesewas,
      estimate: q.estDaysMin === q.estDaysMax ? `${q.estDaysMin} days` : `${q.estDaysMin}–${q.estDaysMax} days`,
    })),
  };
}

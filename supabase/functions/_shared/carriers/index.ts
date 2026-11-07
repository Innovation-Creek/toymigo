// The only way functions reach carriers (CLAUDE.md rule 5).
import type { CarrierCode } from '@toymigo/core';
import type { CarrierAdapter } from './types.ts';
import { staffAdapter } from './staff.ts';
import { stubYango } from './stub.ts';
import { yangoAdapter } from './yango.ts';

export * from './types.ts';

/** Shop / warehouse pin used as the pickup point. */
export function pickupPoint(): { lat: number; lng: number } {
  return {
    lat: Number(Deno.env.get('PICKUP_LAT') ?? '5.6037'),
    lng: Number(Deno.env.get('PICKUP_LNG') ?? '-0.1870'),
  };
}

export function carrierAdapter(code: CarrierCode): CarrierAdapter {
  if (code === 'yango') return Deno.env.get('CARRIER_MODE') === 'live' ? yangoAdapter(pickupPoint()) : stubYango;
  return staffAdapter(code);
}

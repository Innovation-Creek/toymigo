// Carrier choice from the address (docs/delivery.md): Yango inside the Accra zone, otherwise
// the customer picks among Speedaf / EMS rate-table quotes that fit the parcel.
import type { CarrierCode } from './ghana.ts';

export interface GeoPolygon {
  type: 'Polygon';
  coordinates: number[][][]; // [ring][point][lng, lat]; first ring is the outline
}

export interface CarrierRate {
  carrierCode: CarrierCode;
  region: string;
  minWeightG: number;
  maxWeightG: number;
  maxLongestSideCm: number | null;
  feePesewas: number;
  estDaysMin: number;
  estDaysMax: number;
}

export interface Parcel {
  weightG: number;
  longestSideCm: number;
}

export interface RateQuote {
  carrierCode: CarrierCode;
  feePesewas: number;
  estDaysMin: number;
  estDaysMax: number;
}

export type DeliveryChoice =
  { zone: 'accra'; carriers: ['yango'] } | { zone: 'outside'; quotes: RateQuote[] }; // empty = staff quote needed (OD-10)

/** Ray casting on the outer ring; holes are ignored. */
export function pointInPolygon(lng: number, lat: number, polygon: GeoPolygon): boolean {
  const ring = polygon.coordinates[0] ?? [];
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i] as [number, number];
    const [xj, yj] = ring[j] as [number, number];
    if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

export function deliveryOptions(input: {
  address: { region: string; lat: number | null; lng: number | null };
  zones: GeoPolygon[];
  rates: CarrierRate[];
  parcel: Parcel;
}): DeliveryChoice {
  const { address, zones, rates, parcel } = input;
  const inAccra =
    address.lat !== null && address.lng !== null
      ? zones.some((z) => pointInPolygon(address.lng as number, address.lat as number, z))
      : address.region === 'Greater Accra';
  if (inAccra) return { zone: 'accra', carriers: ['yango'] };

  const quotes: RateQuote[] = [];
  for (const code of ['speedaf', 'ghana_post_ems'] as const) {
    const rate = rates.find(
      (r) =>
        r.carrierCode === code &&
        r.region === address.region &&
        parcel.weightG >= r.minWeightG &&
        parcel.weightG < r.maxWeightG &&
        (r.maxLongestSideCm === null || parcel.longestSideCm <= r.maxLongestSideCm),
    );
    if (rate)
      quotes.push({
        carrierCode: code,
        feePesewas: rate.feePesewas,
        estDaysMin: rate.estDaysMin,
        estDaysMax: rate.estDaysMax,
      });
  }
  return { zone: 'outside', quotes };
}

/** Parcel for a cart: total weight, longest side of the largest item (OD-3). */
export function parcelFor(
  lines: {
    quantity: number;
    weightG: number | null;
    lengthCm: number | null;
    widthCm: number | null;
    heightCm: number | null;
  }[],
): Parcel {
  return {
    weightG: lines.reduce((sum, l) => sum + (l.weightG ?? 0) * l.quantity, 0),
    longestSideCm: Math.max(
      0,
      ...lines.map((l) => Math.max(l.lengthCm ?? 0, l.widthCm ?? 0, l.heightCm ?? 0)),
    ),
  };
}

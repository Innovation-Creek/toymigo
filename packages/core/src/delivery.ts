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
// Generous box around Ghana: catches swapped latitude/longitude and typos.
const GHANA_BOUNDS = { minLat: 4.5, maxLat: 11.5, minLng: -3.5, maxLng: 1.5 };

/**
 * Reads a zone outline typed as one "latitude, longitude" corner per line (the order Google Maps
 * copies), closing the shape. Throws an Error with a plain-English message staff can act on.
 */
export function parseZoneOutline(text: string): GeoPolygon {
  const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
  if (lines.length > 200) throw new Error('Use at most 200 corners.');
  const ring = lines.map((line, i) => {
    const m = /^(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)$/.exec(line);
    if (!m) throw new Error(`Line ${i + 1} is not "latitude, longitude": ${line.slice(0, 40)}`);
    const lat = Number(m[1]);
    const lng = Number(m[2]);
    const b = GHANA_BOUNDS;
    if (lat < b.minLat || lat > b.maxLat || lng < b.minLng || lng > b.maxLng) {
      throw new Error(`Line ${i + 1} is outside Ghana. Put latitude first (about 5.6 for Accra), then longitude (about -0.2).`);
    }
    return [lng, lat];
  });
  const first = ring[0];
  const last = ring[ring.length - 1];
  if (first && last && first[0] === last[0] && first[1] === last[1]) ring.pop();
  if (ring.length < 3) throw new Error('An outline needs at least 3 corners.');
  return { type: 'Polygon', coordinates: [[...ring, [...(ring[0] ?? [])]]] };
}

/** The outline as editable text, one "latitude, longitude" per line (closing corner left out). */
export function zoneOutlineText(polygon: GeoPolygon): string {
  return (polygon.coordinates[0] ?? []).slice(0, -1).map(([lng, lat]) => `${lat}, ${lng}`).join('\n');
}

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

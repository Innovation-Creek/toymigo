import { describe, expect, it } from 'vitest';
import { deliveryOptions, parseZoneOutline, pointInPolygon, zoneOutlineText, type CarrierRate } from './delivery.ts';

const accra = {
  type: 'Polygon' as const,
  coordinates: [
    [
      [-0.35, 5.52],
      [-0.35, 5.72],
      [-0.05, 5.72],
      [-0.05, 5.58],
      [-0.15, 5.52],
      [-0.35, 5.52],
    ],
  ],
};

const rates: CarrierRate[] = [
  {
    carrierCode: 'speedaf',
    region: 'Ashanti',
    minWeightG: 0,
    maxWeightG: 10000,
    maxLongestSideCm: 160,
    feePesewas: 7000,
    estDaysMin: 1,
    estDaysMax: 2,
  },
  {
    carrierCode: 'speedaf',
    region: 'Ashanti',
    minWeightG: 10000,
    maxWeightG: 30000,
    maxLongestSideCm: 160,
    feePesewas: 13000,
    estDaysMin: 1,
    estDaysMax: 2,
  },
  {
    carrierCode: 'ghana_post_ems',
    region: 'Ashanti',
    minWeightG: 0,
    maxWeightG: 30000,
    maxLongestSideCm: 120,
    feePesewas: 9000,
    estDaysMin: 2,
    estDaysMax: 3,
  },
];

describe('pointInPolygon', () => {
  it('finds East Legon inside the Accra outline', () => {
    expect(pointInPolygon(-0.165, 5.635, accra)).toBe(true);
  });
  it('finds Kumasi outside', () => {
    expect(pointInPolygon(-1.6163, 6.6666, accra)).toBe(false);
  });
});

describe('deliveryOptions', () => {
  const kumasi = { region: 'Ashanti', lat: 6.6666, lng: -1.6163 };

  it('gives Yango alone inside the zone', () => {
    const result = deliveryOptions({
      address: { region: 'Greater Accra', lat: 5.635, lng: -0.165 },
      zones: [accra],
      rates,
      parcel: { weightG: 5000, longestSideCm: 90 },
    });
    expect(result).toEqual({ zone: 'accra', carriers: ['yango'] });
  });

  it('gives Speedaf and EMS with rate-table fees outside the zone', () => {
    const result = deliveryOptions({
      address: kumasi,
      zones: [accra],
      rates,
      parcel: { weightG: 5000, longestSideCm: 90 },
    });
    expect(result).toEqual({
      zone: 'outside',
      quotes: [
        { carrierCode: 'speedaf', feePesewas: 7000, estDaysMin: 1, estDaysMax: 2 },
        { carrierCode: 'ghana_post_ems', feePesewas: 9000, estDaysMin: 2, estDaysMax: 3 },
      ],
    });
  });

  it('picks the weight band for heavy parcels', () => {
    const result = deliveryOptions({
      address: kumasi,
      zones: [accra],
      rates,
      parcel: { weightG: 20000, longestSideCm: 90 },
    });
    expect(result.zone === 'outside' && result.quotes[0]).toMatchObject({
      carrierCode: 'speedaf',
      feePesewas: 13000,
    });
  });

  it('hides a carrier whose size limit the parcel exceeds', () => {
    const result = deliveryOptions({
      address: kumasi,
      zones: [accra],
      rates,
      parcel: { weightG: 5000, longestSideCm: 125 },
    });
    expect(result.zone === 'outside' && result.quotes.map((q) => q.carrierCode)).toEqual([
      'speedaf',
    ]);
  });

  it('routes to a staff quote when no carrier fits (OD-10)', () => {
    const result = deliveryOptions({
      address: kumasi,
      zones: [accra],
      rates,
      parcel: { weightG: 50000, longestSideCm: 200 },
    });
    expect(result).toEqual({ zone: 'outside', quotes: [] });
  });

  it('decides by region when the address has no pin', () => {
    const result = deliveryOptions({
      address: { region: 'Ashanti', lat: null, lng: null },
      zones: [accra],
      rates,
      parcel: { weightG: 5000, longestSideCm: 90 },
    });
    expect(result.zone).toBe('outside');
  });
});

describe('zone outline text', () => {
  it('reads one "latitude, longitude" corner per line, as copied from Google Maps, and closes the shape', () => {
    expect(parseZoneOutline('5.52, -0.35\n5.72,-0.35\n 5.72 , -0.05 \n')).toEqual({
      type: 'Polygon', coordinates: [[[-0.35, 5.52], [-0.35, 5.72], [-0.05, 5.72], [-0.35, 5.52]]],
    });
  });

  it('round-trips the stored outline back to editable text', () => {
    expect(parseZoneOutline(zoneOutlineText(accra))).toEqual(accra);
  });

  it('refuses fewer than three corners', () => {
    expect(() => parseZoneOutline('5.52, -0.35\n5.72, -0.35')).toThrow(/at least 3/i);
  });

  it('names the line that is not a coordinate', () => {
    expect(() => parseZoneOutline('5.52, -0.35\nEast Legon\n5.72, -0.05')).toThrow(/line 2/i);
  });

  it('refuses points outside Ghana (latitude and longitude swapped, usually)', () => {
    expect(() => parseZoneOutline('-0.35, 5.52\n-0.35, 5.72\n-0.05, 5.72')).toThrow(/outside Ghana/i);
  });
});

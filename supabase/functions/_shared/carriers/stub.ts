// CARRIER_MODE=stub: fixed Yango quotes and a courier that advances one step per sync.
import type { CarrierAdapter, TrackingUpdate } from './types.ts';

const NEXT: Record<string, TrackingUpdate['status']> = { booked: 'picked_up', picked_up: 'in_transit', in_transit: 'delivered' };

export const stubYango: CarrierAdapter = {
  code: 'yango',
  bookingMode: 'api',
  quote: (input) => Promise.resolve({ feePesewas: input.weightG > 20000 ? 6500 : 3500, estimate: 'Today' }),
  book: (d) => Promise.resolve({
    status: 'booked', externalId: `stub-${d.deliveryId.slice(0, 8)}`,
    courierName: 'Kwame (demo courier)', courierPhone: '+233000000000', vehicle: 'Cargo van · GR-0000-00',
    eta: new Date(Date.now() + 45 * 60_000).toISOString(),
  }),
  track: (d) => Promise.resolve(NEXT[d.status] ? { status: NEXT[d.status] } : null),
  cancel: () => Promise.resolve({ cancelled: true }),
};

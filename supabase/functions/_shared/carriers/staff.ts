// Speedaf Ghana and Ghana Post EMS: no self-service booking API (OD-8). Booking is a staff
// task (console To-book queue → record_waybill); quotes come from carrier_rates.
import type { CarrierCode } from '@toymigo/core';
import type { CarrierAdapter } from './types.ts';

export function staffAdapter(code: Extract<CarrierCode, 'speedaf' | 'ghana_post_ems'>): CarrierAdapter {
  return {
    code,
    bookingMode: 'staff',
    quote: () => Promise.resolve(null), // rate table, priced in delivery-options
    book: () => Promise.resolve({ status: 'awaiting_booking' }),
    track: () => Promise.resolve(null), // tracking source pending (OD-9); staff update status
    cancel: () => Promise.resolve({ cancelled: true }),
  };
}

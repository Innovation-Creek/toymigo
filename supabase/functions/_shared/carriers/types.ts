import type { CarrierCode } from '@toymigo/core';

export interface QuoteInput {
  pickup: { lat: number; lng: number };
  dropoff: { lat: number; lng: number };
  weightG: number;
  longestSideCm: number;
}
export interface Quote { feePesewas: number; estimate: string }

export interface DeliveryContext {
  deliveryId: string;
  orderNumber: string;
  recipientName: string;
  recipientPhone: string;
  address: string;
  dropoff: { lat: number; lng: number } | null;
  weightG: number;
  longestSideCm: number;
}
export type BookingResult =
  | { status: 'booked'; externalId: string; courierName?: string; courierPhone?: string; vehicle?: string; eta?: string }
  | { status: 'awaiting_booking' };

export interface DeliveryRecord { id: string; externalId: string | null; status: string }
export interface TrackingUpdate {
  status: 'booked' | 'picked_up' | 'in_transit' | 'delivered' | 'failed' | 'cancelled';
  courierName?: string; courierPhone?: string; vehicle?: string; eta?: string;
}

export interface CarrierAdapter {
  code: CarrierCode;
  bookingMode: 'api' | 'staff';
  quote(input: QuoteInput): Promise<Quote | null>; // null = can't serve
  book(delivery: DeliveryContext): Promise<BookingResult>;
  track(delivery: DeliveryRecord): Promise<TrackingUpdate | null>;
  cancel(delivery: DeliveryRecord): Promise<{ cancelled: boolean }>;
}

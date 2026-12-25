// Request/response contracts for the Edge Functions. Clients send IDs and quantities only.
import { z } from 'zod';
import { CARRIER_CODES } from './ghana.ts';
import { PAYMENT_METHODS } from './offline-payments.ts';

export const cartLineSchema = z.object({
  variantId: z.guid(),
  quantity: z.int().min(1).max(10),
});

export const deliveryOptionsRequestSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(20),
  addressId: z.guid(),
});
export type DeliveryOptionsRequest = z.infer<typeof deliveryOptionsRequestSchema>;

export const deliveryOptionSchema = z.object({
  carrierCode: z.enum(CARRIER_CODES),
  label: z.string(),
  feePesewas: z.int().nonnegative(),
  estimate: z.string(),
});
export const deliveryOptionsResponseSchema = z.object({
  zone: z.enum(['accra', 'outside']),
  options: z.array(deliveryOptionSchema),
  staffQuoteNeeded: z.boolean(),
});
export type DeliveryOptionsResponse = z.infer<typeof deliveryOptionsResponseSchema>;

export const checkoutCreateRequestSchema = z.object({
  items: z.array(cartLineSchema).min(1).max(20),
  addressId: z.guid(),
  carrierCode: z.enum(CARRIER_CODES),
  promoCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9]{3,20}$/)
    .optional(),
  channel: z.enum(['web', 'mobile']),
  returnUrl: z.url().optional(),
  /** The customer ticked "updates on WhatsApp"; app versions without the box leave it out. */
  whatsappUpdates: z.boolean().optional(),
  /** Left out by app versions from before offline payments: Paystack. */
  paymentMethod: z.enum(PAYMENT_METHODS).optional(),
});
export type CheckoutCreateRequest = z.infer<typeof checkoutCreateRequestSchema>;

export const checkoutCreateResponseSchema = z.object({
  orderId: z.guid(),
  orderNumber: z.string(),
  totalPesewas: z.int(),
  /** Paystack's page and reference; null for offline payments. */
  authorizationUrl: z.url().nullable(),
  reference: z.string().nullable(),
});
export type CheckoutCreateResponse = z.infer<typeof checkoutCreateResponseSchema>;

export const errorResponseSchema = z.object({
  error: z.object({ code: z.string(), message: z.string() }),
});
export type ErrorResponse = z.infer<typeof errorResponseSchema>;

export const previewRequestSchema = z.object({ token: z.string().min(1).max(1000) });
export type PreviewRequest = z.infer<typeof previewRequestSchema>;

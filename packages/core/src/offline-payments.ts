// Offline payments (AD-27): what checkout may offer. Pure; create_offline_order() in SQL enforces the same rules.
import { z } from 'zod';

export const PAYMENT_METHODS = ['paystack', 'transfer', 'on_delivery'] as const;
export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const PAYMENT_METHOD_LABELS: Readonly<Record<PaymentMethod, string>> = {
  paystack: 'Paystack', transfer: 'MoMo or bank transfer', on_delivery: 'Pay on delivery',
};

/** site_settings.offline_payments. Public: customers need the account details to pay. */
export const offlinePaymentsSchema = z.object({
  transfer: z.boolean(),
  onDelivery: z.boolean(),
  momoNumber: z.string().regex(/^\+233\d{9}$/),
  momoName: z.string().min(2).max(80),
  bankDetails: z.string().max(300).optional(),
  holdHours: z.int().min(1).max(72),
  maxOnDeliveryPesewas: z.int().positive(),
});
export type OfflinePayments = z.infer<typeof offlinePaymentsSchema>;

/** The setting from getPublicSettings(), or null when it isn't set up. */
export const offlinePaymentsFrom = (settings: Record<string, unknown>): OfflinePayments | null =>
  offlinePaymentsSchema.safeParse(settings.offline_payments).data ?? null;

/** The offline methods this order may use. */
export function offlineMethods(config: OfflinePayments | null, zone: 'accra' | 'outside' | undefined, totalPesewas: number): ('transfer' | 'on_delivery')[] {
  if (!config) return [];
  return [
    ...(config.transfer ? ['transfer' as const] : []),
    ...(config.onDelivery && zone === 'accra' && totalPesewas <= config.maxOnDeliveryPesewas ? ['on_delivery' as const] : []),
  ];
}

/** True while an offline order still owes money, so its pages show how to pay. */
export const owesOffline = (o: { payment_method: string; paid_at: string | null; status: string }) =>
  o.payment_method !== 'paystack' && !o.paid_at && !['payment_failed', 'cancelled', 'refunded', 'on_hold'].includes(o.status);

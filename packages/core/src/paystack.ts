// Paystack options an Admin sets in the console (AD-28). Pure; checkout-create enforces them. The secret key is
// a function secret (PAYSTACK_SECRET_KEY), never a setting.
import { z } from 'zod';

/** Paystack's names for the ways to pay we offer. */
export const PAYSTACK_CHANNELS = ['mobile_money', 'card'] as const;
export type PaystackChannel = (typeof PAYSTACK_CHANNELS)[number];

/** site_settings.paystack. Public: checkout shows what's accepted. */
export const paystackConfigSchema = z.object({
  enabled: z.boolean(),
  channels: z.array(z.enum(PAYSTACK_CHANNELS)).min(1),
});
export type PaystackConfig = z.infer<typeof paystackConfigSchema>;

/** The setting from getPublicSettings(). Never saved means on, with every channel. */
export const paystackFrom = (settings: Record<string, unknown>): PaystackConfig =>
  paystackConfigSchema.safeParse(settings.paystack).data ?? { enabled: true, channels: [...PAYSTACK_CHANNELS] };

/** "Mobile Money or card", for checkout. */
export const paystackChannelsText = (channels: readonly PaystackChannel[]) =>
  PAYSTACK_CHANNELS.filter((c) => channels.includes(c)).map((c) => (c === 'card' ? 'card' : 'Mobile Money')).join(' or ');

/** What paystack-test found. demo: PAYSTACK_MODE=stub, no money moves. */
export type PaystackCheck = { mode: 'demo' | 'test' | 'live' };

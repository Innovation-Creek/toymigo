'use server';
import { toE164Ghana } from '@toymigo/api';
import { PAYSTACK_CHANNELS, WHATSAPP_UPDATES, offlinePaymentsSchema, parseZoneOutline, paystackConfigSchema, whatsappConfigSchema, type GeoPolygon, type PaystackCheck } from '@toymigo/core';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { accraTime, cedis, fields } from '@/lib/form';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/settings');
  await revalidateStorefront(['content']);
  return { ok: true };
};

const ghanaPhone = z.string().trim().transform(toE164Ghana).pipe(z.string().regex(/^\+233\d{9}$/));

const contactsInput = z.object({
  companyName: z.string().trim().min(2).max(120),
  supportPhone: ghanaPhone,
  supportEmail: z.email().max(200).optional(),
});

/** Public contacts: shown in the website footer and help screens. */
export async function saveContacts(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = contactsInput.safeParse(fields(form));
  if (!input.success) return { error: 'Enter the company name, a Ghana phone number (e.g. 024 123 4567) and a valid email.' };
  const { companyName, supportPhone, supportEmail } = input.data;
  const { error } = await client.from('site_settings').upsert([
    { key: 'company_name', value: companyName, is_public: true },
    { key: 'support_phone', value: supportPhone, is_public: true },
    ...(supportEmail ? [{ key: 'support_email', value: supportEmail, is_public: true }] : []),
  ], { onConflict: 'key' });
  // value is NOT NULL, so a cleared email removes the setting.
  const cleared = !error && !supportEmail ? await client.from('site_settings').delete().eq('key', 'support_email') : null;
  return error || cleared?.error ? { error: 'Could not save the contacts.' } : done();
}

export async function saveRefundThreshold(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const amount = cedis(form.get('threshold'));
  if (amount === null || amount < 0) return { error: 'Enter an amount like 500.00' };
  const { error } = await client.from('site_settings').upsert({ key: 'refund_approval_threshold_pesewas', value: amount, is_public: false }, { onConflict: 'key' });
  return error ? { error: 'Could not save the threshold.' } : done();
}

const thankYouInput = z.object({
  percent: z.coerce.number().int().min(0).max(50),
  months: z.coerce.number().int().min(1).max(24),
});

/** AD-23: the personal code each customer gets when an order is delivered; 0% switches it off. */
export async function saveThankYou(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = thankYouInput.safeParse(fields(form));
  if (!input.success) return { error: 'Enter a percent from 0 to 50 and 1 to 24 months.' };
  const { error } = await client.from('site_settings').upsert([
    { key: 'thank_you_percent', value: input.data.percent, is_public: false },
    { key: 'thank_you_valid_months', value: input.data.months, is_public: false },
  ], { onConflict: 'key' });
  return error ? { error: 'Could not save the thank-you code.' } : done();
}

const rateInput = z.object({
  id: z.guid(), daysMin: z.coerce.number().int().min(0).max(30), daysMax: z.coerce.number().int().min(0).max(30),
});

/** Speedaf/EMS price list for one region and weight band; delivery-options reads it on every quote. */
export async function saveRate(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = rateInput.safeParse(fields(form));
  const fee = cedis(form.get('fee'));
  if (!input.success || fee === null || fee < 0) return { error: 'Enter a fee like 85.00 and whole days.' };
  if (input.data.daysMax < input.data.daysMin) return { error: 'The longest time must not be shorter than the shortest.' };
  const { error } = await client.from('carrier_rates')
    .update({ fee_pesewas: fee, est_days_min: input.data.daysMin, est_days_max: input.data.daysMax }).eq('id', input.data.id);
  return error ? { error: 'Could not save the rate.' } : done();
}

const promoInput = z.object({
  id: z.guid().optional(),
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9]{3,20}$/).optional(),
  kind: z.enum(['percent', 'fixed']),
  value: z.string().trim(),
  minSubtotal: z.string().trim().optional(),
  maxUses: z.coerce.number().int().positive().optional(),
  startsAt: accraTime.optional(),
  endsAt: accraTime.optional(),
  isActive: z.enum(['true', 'false']).optional(),
});

/** Create a promo code (code required) or edit one (id; the code itself never changes). */
export async function savePromotion(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = promoInput.safeParse(fields(form));
  if (!input.success) return { error: 'Check the code (3–20 letters or numbers), type and value.' };
  const v = input.data;
  const code = v.code;
  if (!v.id && !code) return { error: 'Enter a code of 3–20 letters or numbers.' };
  // Percent is a whole number 1–100; fixed is an amount in cedis stored as pesewas.
  const value = v.kind === 'percent' ? Number(v.value) : cedis(v.value);
  if (value === null || !Number.isInteger(value) || value <= 0 || (v.kind === 'percent' && value > 100)) {
    return { error: v.kind === 'percent' ? 'Enter a percentage from 1 to 100.' : 'Enter the discount like 50.00' };
  }
  const minSubtotal = v.minSubtotal ? cedis(v.minSubtotal) : 0;
  if (minSubtotal === null || minSubtotal < 0) return { error: 'Enter the minimum order like 500.00, or leave it blank.' };
  if (v.startsAt && v.endsAt && v.endsAt <= v.startsAt) return { error: 'The end must be after the start.' };
  const row = {
    kind: v.kind, value, min_subtotal_pesewas: minSubtotal, max_uses: v.maxUses ?? null,
    starts_at: v.startsAt ?? null, ends_at: v.endsAt ?? null, is_active: v.isActive !== 'false',
  };
  const { error } = v.id
    ? await client.from('promotions').update(row).eq('id', v.id)
    : await client.from('promotions').insert({ ...row, code: code ?? '' });
  if (error) return { error: error.code === '23505' ? 'That code already exists.' : 'Could not save the promo code.' };
  revalidatePath('/settings/promotions');
  return { ok: true };
}

const zoneInput = z.object({ id: z.guid(), outline: z.string().max(10000), isActive: z.enum(['true', 'false']) });

/** Redraw the Accra zone (Yango, same day) from corners copied out of Google Maps. */
export async function saveZone(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = zoneInput.safeParse(fields(form));
  if (!input.success) return { error: 'Invalid request.' };
  let polygon: GeoPolygon;
  try {
    polygon = parseZoneOutline(input.data.outline);
  } catch (e) {
    return { error: e instanceof Error ? e.message : 'Check the corners.' };
  }
  const { error } = await client.from('delivery_zones')
    .update({ polygon: { type: polygon.type, coordinates: polygon.coordinates }, is_active: input.data.isActive === 'true' }).eq('id', input.data.id);
  if (error) return { error: 'Could not save the zone.' };
  revalidatePath('/settings/zone');
  return { ok: true };
}

/** AD-26: order updates on WhatsApp. The access token is a function secret, never entered here. */
export async function saveWhatsapp(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = fields(form);
  const config = whatsappConfigSchema.safeParse({
    phoneNumberId: input.phoneNumberId, language: input.language,
    templates: Object.fromEntries(WHATSAPP_UPDATES.filter((u) => input[u.kind]).map((u) => [u.kind, input[u.kind]])),
  });
  if (!config.success) return { error: 'Enter the phone number ID (digits only) and template names with small letters, numbers and _ only.' };
  const enabled = input.enabled === 'true';
  if (enabled && Object.keys(config.data.templates).length === 0) return { error: 'Enter at least one template name, or switch order updates off.' };
  const { error } = await client.from('site_settings').upsert([
    { key: 'whatsapp_updates', value: config.data, is_public: false },
    { key: 'whatsapp_updates_enabled', value: enabled, is_public: true }, // checkout shows the consent box only when on
  ], { onConflict: 'key' });
  if (error) return { error: 'Could not save the WhatsApp settings.' };
  revalidatePath('/settings/whatsapp');
  return { ok: true };
}

export async function sendWhatsappTest(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const phone = ghanaPhone.safeParse(form.get('phone'));
  if (!phone.success) return { error: 'Enter a Ghana phone number, e.g. 024 123 4567.' };
  const { error } = await client.functions.invoke('whatsapp-test', { body: { phone: phone.data } });
  if (!error) return { ok: true };
  const body = await (error as { context?: Response }).context?.json().catch(() => null);
  return { error: body?.error?.message ?? 'Could not send the test message.' };
}

/** AD-27: MoMo/bank transfer and pay on delivery. Public, so checkout can offer them and show where to pay. */
export async function saveOfflinePayments(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = fields(form);
  const phone = ghanaPhone.safeParse(input.momoNumber);
  if (!phone.success) return { error: 'Enter the MoMo number as a Ghana phone number, e.g. 024 123 4567.' };
  const max = cedis(form.get('maxOnDelivery'));
  if (max === null || max <= 0) return { error: 'Enter the largest pay-on-delivery order like 5000.00' };
  const value = offlinePaymentsSchema.safeParse({
    transfer: input.transfer === 'true', onDelivery: input.onDelivery === 'true', momoNumber: phone.data,
    momoName: String(input.momoName ?? '').trim(), holdHours: Number(input.holdHours), maxOnDeliveryPesewas: max,
    ...(input.bankDetails ? { bankDetails: String(input.bankDetails).trim() } : {}),
  });
  if (!value.success) return { error: 'Check the account name and the hours (1 to 72).' };
  const { error } = await client.from('site_settings').upsert({ key: 'offline_payments', value: value.data, is_public: true }, { onConflict: 'key' });
  if (error) return { error: 'Could not save the payment settings.' };
  revalidatePath('/settings/payments');
  return { ok: true };
}

/** AD-28: paying online. The secret key is a function secret, never entered here. */
export async function savePaystack(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const value = paystackConfigSchema.safeParse({ enabled: form.get('enabled') === 'true', channels: PAYSTACK_CHANNELS.filter((c) => form.get(c) === 'on') });
  if (!value.success) return { error: 'Tick at least one way to pay. To stop online payments, choose Off.' };
  const { error } = await client.from('site_settings').upsert({ key: 'paystack', value: value.data, is_public: true }, { onConflict: 'key' });
  if (error) return { error: 'Could not save the Paystack settings.' };
  revalidatePath('/settings/payments');
  return { ok: true };
}

const PAYSTACK_MODES: Record<PaystackCheck['mode'], string> = {
  live: 'Connected in live mode: customers pay real money.',
  test: 'Connected in test mode: only Paystack\'s test cards and numbers work.',
  demo: 'Demo mode: a stand-in page is used and no money moves.',
};

export async function checkPaystack(): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const { data, error } = await client.functions.invoke<PaystackCheck>('paystack-test', { body: {} });
  if (data) return { ok: true, message: PAYSTACK_MODES[data.mode] };
  const body = await (error as { context?: Response }).context?.json().catch(() => null);
  return { error: body?.error?.message ?? 'Could not check the connection.' };
}

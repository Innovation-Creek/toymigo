'use server';
import { toE164Ghana } from '@toymigo/api';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { cedis, fields } from '@/lib/form';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/settings');
  await revalidateStorefront(['content']);
  return { ok: true };
};

const contactsInput = z.object({
  companyName: z.string().trim().min(2).max(120),
  supportPhone: z.string().trim().transform(toE164Ghana).pipe(z.string().regex(/^\+233\d{9}$/)),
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

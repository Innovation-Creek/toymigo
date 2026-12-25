'use server';
import { canStaffTransition, ORDER_STATUSES, toPesewas } from '@toymigo/core';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff } from '@/lib/staff';

export interface ActionState { ok?: boolean; error?: string; message?: string }

const statusInput = z.object({ orderId: z.guid(), to: z.enum(ORDER_STATUSES) });

// The DB trigger enforces the state machine and RLS enforces fulfilment+MFA; this checks first
// so staff get a readable message.
export async function setOrderStatus(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('fulfilment');
  const input = statusInput.safeParse({ orderId: form.get('orderId'), to: form.get('to') });
  if (!input.success) return { error: 'Invalid request.' };
  const { data: order } = await client.from('orders').select('status').eq('id', input.data.orderId).single();
  if (!order || !canStaffTransition(order.status, input.data.to)) return { error: 'That step is not allowed from the current status.' };
  const { error } = await client.from('orders').update({ status: input.data.to }).eq('id', input.data.orderId);
  if (error) return { error: 'Could not update the order.' };
  revalidatePath(`/orders/${input.data.orderId}`);
  return { ok: true };
}

export async function dispatchOrder(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('fulfilment');
  const orderId = z.guid().safeParse(form.get('orderId'));
  if (!orderId.success) return { error: 'Invalid request.' };
  const { error } = await client.functions.invoke('delivery-dispatch', { body: { orderId: orderId.data } });
  if (error) {
    const body = await (error as { context?: Response }).context?.json().catch(() => null);
    return { error: body?.error?.message ?? 'Could not book the courier.' };
  }
  revalidatePath(`/orders/${orderId.data}`);
  return { ok: true };
}

const waybillInput = z.object({ deliveryId: z.guid(), orderId: z.guid(), waybill: z.string().trim().regex(/^[A-Za-z0-9-]{4,40}$/), cost: z.string().trim() });

export async function recordWaybill(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('fulfilment');
  const input = waybillInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Enter the waybill number (letters, numbers, dashes).' };
  let cost: number;
  try { cost = toPesewas(input.data.cost); } catch { return { error: 'Enter the cost like 120.00' }; }
  const { error } = await client.rpc('record_waybill', { p_delivery_id: input.data.deliveryId, p_waybill: input.data.waybill, p_actual_cost_pesewas: cost });
  if (error) return { error: 'Could not record the waybill.' };
  revalidatePath(`/orders/${input.data.orderId}`);
  revalidatePath('/fulfilment');
  return { ok: true };
}

/** Pulls courier status now instead of waiting for the scheduled sync. */
export async function syncCouriers(): Promise<ActionState> {
  await requireStaff('fulfilment');
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/delivery-sync`, {
    method: 'POST', headers: { 'x-cron-secret': process.env.CRON_SECRET ?? '', 'Content-Type': 'application/json' }, body: '{}',
  }).catch(() => null);
  if (!res?.ok) return { error: 'Courier sync failed.' };
  revalidatePath('/orders', 'layout');
  return { ok: true };
}

/** Runs refund-process now (pg_cron also runs it each minute); a failure here only delays sending. */
async function sendApprovedRefunds(client: Awaited<ReturnType<typeof requireStaff>>['client']) {
  const { error } = await client.functions.invoke('refund-process', { body: {} });
  if (error) console.error('refund-process call failed; the scheduled run will retry', error.message);
}

const refundInput = z.object({ orderId: z.guid(), amount: z.string().trim(), reason: z.string().trim().min(3).max(500) });

export async function requestRefund(_: ActionState, form: FormData): Promise<ActionState> {
  const { client, user } = await requireStaff('support');
  const input = refundInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Enter an amount and a reason (at least 3 characters).' };
  let amount: number;
  try { amount = toPesewas(input.data.amount); } catch { return { error: 'Enter the amount like 120.00' }; }
  if (amount <= 0) return { error: 'Enter an amount above zero.' };
  // The DB checks the amount against what is still refundable and applies the approval threshold.
  const { data, error } = await client.from('refunds')
    .insert({ order_id: input.data.orderId, amount_pesewas: amount, reason: input.data.reason, requested_by: user.id })
    .select('status').single();
  if (error) {
    return { error: error.message.includes('refundable') ? 'That is more than is left to refund on this order.'
      : error.message.includes('refunds need') ? 'This order cannot be refunded in its current status.'
      : 'Could not request the refund.' };
  }
  if (data.status === 'approved') await sendApprovedRefunds(client);
  revalidatePath(`/orders/${input.data.orderId}`);
  return { ok: true };
}

const decisionInput = z.object({ refundId: z.guid(), orderId: z.guid(), decision: z.enum(['approved', 'rejected']) });

export async function decideRefund(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = decisionInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Invalid request.' };
  const { data, error } = await client.from('refunds').update({ status: input.data.decision })
    .eq('id', input.data.refundId).eq('status', 'requested').select('id');
  if (error || !data?.length) return { error: 'Could not update the refund. It may already be decided.' };
  if (input.data.decision === 'approved') await sendApprovedRefunds(client);
  revalidatePath(`/orders/${input.data.orderId}`);
  revalidatePath('/orders');
  return { ok: true };
}

const resolveInput = z.object({ refundId: z.guid(), orderId: z.guid(), outcome: z.enum(['processed', 'failed']), providerId: z.string().trim().max(60).optional() });

/** Records what the Paystack dashboard shows for a refund whose answer was lost. */
export async function resolveRefund(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = resolveInput.safeParse(Object.fromEntries([...form].filter(([, v]) => v !== '')));
  if (!input.success) return { error: 'Invalid request.' };
  const { error } = await client.rpc('resolve_refund', {
    p_refund_id: input.data.refundId, p_processed: input.data.outcome === 'processed', p_provider_refund_id: input.data.providerId ?? '',
  });
  if (error) return { error: 'Could not update the refund. It may already be settled.' };
  revalidatePath(`/orders/${input.data.orderId}`);
  return { ok: true };
}

const confirmInput = z.object({ orderId: z.guid(), reference: z.string().trim().min(3).max(60), amount: z.string() });
const CONFIRM_ERRORS: Record<string, string> = {
  amount_mismatch: 'That isn\'t the order total. Don\'t confirm a different amount: call the customer.',
  reference_used: 'That transaction ID was already used for another order. Check it again.',
  invalid_reference: 'Enter the transaction ID from the MoMo or bank message (letters, numbers, . / - only).',
  already_paid: 'This order is already paid.',
  wrong_status: 'This order was cancelled or closed. Send the money back to the customer.',
};

/** AD-27: an admin has seen the money in the account. The database checks role, MFA, amount and reuse. */
export async function confirmOfflinePayment(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('admin');
  const input = confirmInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Enter the transaction ID and the amount.' };
  let amount: number;
  try { amount = toPesewas(input.data.amount); } catch { return { error: 'Enter the amount like 120.00' }; }
  const { error } = await client.rpc('confirm_offline_payment', { p_order_id: input.data.orderId, p_reference: input.data.reference, p_amount_pesewas: amount });
  if (error) return { error: CONFIRM_ERRORS[error.message] ?? 'Could not confirm the payment.' };
  revalidatePath(`/orders/${input.data.orderId}`);
  revalidatePath('/orders');
  return { ok: true };
}

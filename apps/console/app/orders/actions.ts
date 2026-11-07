'use server';
import { canStaffTransition, ORDER_STATUSES, toPesewas } from '@toymigo/core';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff } from '@/lib/staff';

export interface ActionState { ok?: boolean; error?: string }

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

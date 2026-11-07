// Edge Function calls. Responses are parsed with the shared schemas; errors keep the
// function's { error: { code, message } } so the UI can show the plain-English message.
import {
  checkoutCreateResponseSchema, deliveryOptionsResponseSchema, errorResponseSchema,
  type CheckoutCreateRequest, type DeliveryOptionsRequest,
} from '@toymigo/core';
import type { Client } from './client.ts';

export class CheckoutError extends Error {
  constructor(public code: string, message: string) { super(message); }
}

async function invoke(client: Client, name: string, body: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await client.functions.invoke(name, { body });
  if (!error) return data;
  const context = (error as { context?: Response }).context;
  const parsed = errorResponseSchema.safeParse(context ? await context.json().catch(() => null) : null);
  if (parsed.success) throw new CheckoutError(parsed.data.error.code, parsed.data.error.message);
  throw new CheckoutError('network', 'We could not reach ToyMigo. Check your connection and try again.');
}

export async function getDeliveryOptions(client: Client, req: DeliveryOptionsRequest) {
  return deliveryOptionsResponseSchema.parse(await invoke(client, 'delivery-options', { ...req }));
}

export async function createCheckout(client: Client, req: CheckoutCreateRequest) {
  return checkoutCreateResponseSchema.parse(await invoke(client, 'checkout-create', { ...req }));
}

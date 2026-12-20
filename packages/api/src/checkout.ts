// Edge Function calls. Responses are parsed with the shared schemas; errors keep the
// function's { error: { code, message } } so the UI can show the plain-English message.
import {
  assistantReplySchema, checkoutCreateResponseSchema, deliveryOptionsResponseSchema, errorResponseSchema,
  type AssistantTurn, type CheckoutCreateRequest, type DeliveryOptionsRequest,
} from '@toymigo/core';
import type { SavedCartLine } from './cart-sync.ts';
import { maybe, must, type Client } from './client.ts';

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

/**
 * Saves the signed-in customer's cart and returns what was stored. merge=true (at sign-in)
 * combines it with the saved cart; otherwise it replaces it. Hidden or unknown items are dropped.
 */
export async function saveCart(client: Client, lines: SavedCartLine[], merge = false): Promise<SavedCartLine[]> {
  const rows = must(await client.rpc('save_cart', { p_lines: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })), p_merge: merge }));
  return rows.map((r) => ({ variantId: r.variant_id, quantity: r.quantity }));
}

/** The discount a promo code gives on this subtotal, in pesewas, or null when it doesn't apply. A preview:
 * checkout recomputes it from server prices. */
export async function previewPromo(client: Client, code: string, subtotalPesewas: number): Promise<number | null> {
  return maybe(await client.rpc('promo_discount', { p_code: code, p_subtotal_pesewas: subtotalPesewas }));
}

/** Deletes the signed-in customer's account (account-delete). Throws CheckoutError with a readable message. */
export async function deleteAccount(client: Client): Promise<void> {
  await invoke(client, 'account-delete', {});
}

/** The shopping assistant's answer to the conversation so far (oldest first, ending with the customer). */
export async function askAssistant(client: Client, messages: AssistantTurn[]): Promise<string> {
  return assistantReplySchema.parse(await invoke(client, 'assistant-chat', { messages })).reply;
}

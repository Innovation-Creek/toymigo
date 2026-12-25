// Paystack client. PAYSTACK_MODE=stub (local/staging demo) swaps the HTTP calls for a local
// stub checkout that sends a correctly signed webhook, so the webhook stays the only path to "paid".
import type { PaystackChannel, PaystackCheck } from '@toymigo/core';
import { adminClient } from './supabase.ts';

const API = 'https://api.paystack.co';
const isStub = () => Deno.env.get('PAYSTACK_MODE') === 'stub';
const secret = () => {
  const s = Deno.env.get('PAYSTACK_SECRET_KEY');
  if (!s) throw new Error('Missing env PAYSTACK_SECRET_KEY');
  return s;
};

export async function initializeTransaction(input: {
  email: string; amountPesewas: number; reference: string; callbackUrl: string; orderId: string; channels: PaystackChannel[];
}): Promise<{ authorizationUrl: string }> {
  if (isStub()) {
    const base = Deno.env.get('PUBLIC_FUNCTIONS_URL') ?? 'http://127.0.0.1:54421/functions/v1';
    const q = new URLSearchParams({ reference: input.reference, callback_url: input.callbackUrl });
    return { authorizationUrl: `${base}/paystack-stub?${q}` };
  }
  const res = await fetch(`${API}/transaction/initialize`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: input.email, amount: input.amountPesewas, currency: 'GHS', reference: input.reference,
      callback_url: input.callbackUrl, channels: input.channels, metadata: { order_id: input.orderId },
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.status) throw new Error(`paystack initialize failed: ${res.status}`);
  return { authorizationUrl: body.data.authorization_url };
}

/** Asks Paystack for the account balance (and drops it): the cheapest call that needs a valid secret key. */
export async function checkConnection(): Promise<PaystackCheck | { problem: 'no_key' | 'bad_key' | 'network' }> {
  if (isStub()) return { mode: 'demo' };
  const key = Deno.env.get('PAYSTACK_SECRET_KEY');
  if (!key) return { problem: 'no_key' };
  try {
    const res = await fetch(`${API}/balance`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10_000) });
    if (res.status === 401 || res.status === 403) return { problem: 'bad_key' };
    if (!res.ok) return { problem: 'network' };
    return { mode: key.startsWith('sk_live_') ? 'live' : 'test' };
  } catch (err) {
    console.error('paystack check failed', err instanceof Error ? err.name : 'unknown');
    return { problem: 'network' };
  }
}

export interface VerifiedTransaction {
  status: string; amountPesewas: number; currency: string; channel: string | null; reference: string;
}

export async function verifyTransaction(reference: string): Promise<VerifiedTransaction> {
  if (isStub()) {
    // The stub "processor" approves exactly what was initialized.
    const { data, error } = await adminClient().from('payments').select('amount_pesewas').eq('reference', reference).single();
    if (error || !data) throw new Error('stub verify: unknown reference');
    return { status: 'success', amountPesewas: data.amount_pesewas, currency: 'GHS', channel: 'mobile_money', reference };
  }
  const res = await fetch(`${API}/transaction/verify/${encodeURIComponent(reference)}`, {
    headers: { Authorization: `Bearer ${secret()}` },
  });
  const body = await res.json();
  if (!res.ok || !body.status) throw new Error(`paystack verify failed: ${res.status}`);
  return {
    status: body.data.status, amountPesewas: body.data.amount, currency: body.data.currency,
    channel: body.data.channel ?? null, reference: body.data.reference,
  };
}

export async function sign(rawBody: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret()), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  return Array.from(new Uint8Array(mac), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time compare of x-paystack-signature against HMAC-SHA512(raw body). */
export async function signatureValid(rawBody: string, header: string | null): Promise<boolean> {
  if (!header) return false;
  const expected = await sign(rawBody);
  if (expected.length !== header.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ header.charCodeAt(i);
  return diff === 0;
}

export function newReference(orderNumber: string): string {
  const suffix = Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('');
  return `${orderNumber}-${suffix}`;
}

/** Paystack answered and said no, so nothing was created (unlike a timeout, which is unknown). */
export class PaystackRejected extends Error {}

export type RefundState = 'processing' | 'processed' | 'failed';
const refundState = (s: string): RefundState => (s === 'processed' ? 'processed' : s === 'failed' ? 'failed' : 'processing');

/** POST /refund. The stub "processor" refunds at once. */
export async function createRefund(reference: string, amountPesewas: number): Promise<{ id: string; state: RefundState }> {
  if (isStub()) return { id: `stub-refund-${crypto.randomUUID()}`, state: 'processed' };
  const res = await fetch(`${API}/refund`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${secret()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ transaction: reference, amount: amountPesewas }),
  });
  if (res.status >= 500) throw new Error(`paystack refund error: ${res.status}`); // outcome unknown
  const body = await res.json().catch(() => null);
  // A 4xx is a refusal even without a readable body; an unreadable 2xx is an unknown outcome.
  if (!body && res.ok) throw new Error('paystack refund: unreadable response');
  if (!body) throw new PaystackRejected(`paystack refund rejected: ${res.status}`);
  if (!res.ok || !body.status) throw new PaystackRejected(`paystack refund rejected: ${res.status}`);
  return { id: String(body.data.id), state: refundState(String(body.data.status)) };
}

/** GET /refund/:id: the refund's settled state, re-read rather than trusted from a webhook. */
export async function fetchRefund(id: string): Promise<RefundState> {
  if (isStub()) return 'processed';
  const res = await fetch(`${API}/refund/${encodeURIComponent(id)}`, { headers: { Authorization: `Bearer ${secret()}` } });
  const body = await res.json();
  if (!res.ok || !body.status) throw new Error(`paystack refund lookup failed: ${res.status}`);
  return refundState(String(body.data.status));
}

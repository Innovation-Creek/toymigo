// Paystack client. PAYSTACK_MODE=stub (local/staging demo) swaps the HTTP calls for a local
// stub checkout that sends a correctly signed webhook, so the webhook stays the only path to "paid".
import { adminClient } from './supabase.ts';

const API = 'https://api.paystack.co';
const isStub = () => Deno.env.get('PAYSTACK_MODE') === 'stub';
const secret = () => {
  const s = Deno.env.get('PAYSTACK_SECRET_KEY');
  if (!s) throw new Error('Missing env PAYSTACK_SECRET_KEY');
  return s;
};

export async function initializeTransaction(input: {
  email: string; amountPesewas: number; reference: string; callbackUrl: string; orderId: string;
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
      callback_url: input.callbackUrl, channels: ['mobile_money', 'card'], metadata: { order_id: input.orderId },
    }),
  });
  const body = await res.json();
  if (!res.ok || !body.status) throw new Error(`paystack initialize failed: ${res.status}`);
  return { authorizationUrl: body.data.authorization_url };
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

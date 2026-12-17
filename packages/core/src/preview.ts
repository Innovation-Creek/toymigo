// Signed, short-lived links that let staff see draft content on the real storefront.
// The console signs; the content-preview Edge Function verifies and reads the draft.

export const PREVIEW_ENTITIES = ['pages'] as const;
export type PreviewTarget = { entity: (typeof PREVIEW_ENTITIES)[number]; id: string };

const TTL_SECONDS = 15 * 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const enc = new TextEncoder();

const toB64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function fromB64url(s: string): Uint8Array<ArrayBuffer> | null {
  if (!/^[A-Za-z0-9_-]+$/.test(s)) return null;
  try {
    return Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string) {
  if (secret.length < 32) throw new RangeError('Preview secret must be at least 32 characters.');
  return crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

export async function signPreviewToken(secret: string, target: PreviewTarget, now: Date, ttlSeconds = TTL_SECONDS): Promise<string> {
  const body = toB64url(enc.encode(JSON.stringify({ ...target, exp: Math.floor(now.getTime() / 1000) + ttlSeconds })));
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body)));
  return `${body}.${toB64url(sig)}`;
}

/** The previewed entity, or null when the token is malformed, forged or expired. */
export async function verifyPreviewToken(secret: string, token: string, now: Date): Promise<PreviewTarget | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sigText] = parts as [string, string];
  const sig = fromB64url(sigText);
  if (!body || !sig) return null;
  // crypto.subtle.verify compares in constant time.
  if (!(await crypto.subtle.verify('HMAC', await hmacKey(secret), sig, enc.encode(body)))) return null;
  const raw = fromB64url(body);
  if (!raw) return null;
  let claims: unknown;
  try {
    claims = JSON.parse(new TextDecoder().decode(raw));
  } catch {
    return null;
  }
  if (typeof claims !== 'object' || claims === null) return null;
  const { entity, id, exp } = claims as Record<string, unknown>;
  if (!PREVIEW_ENTITIES.includes(entity as PreviewTarget['entity']) || typeof id !== 'string' || !UUID.test(id)) return null;
  if (typeof exp !== 'number' || now.getTime() / 1000 >= exp) return null;
  return { entity: entity as PreviewTarget['entity'], id };
}

// A chat app the shopping assistant answers on (AD-25). Add one by writing an adapter and listing it
// in assistant-webhook/index.ts; see docs/assistant-channels.md.
import type { ChannelMessage } from '@toymigo/core';

export interface ChannelAdapter {
  /** Lower-case name: the webhook path (/assistant-webhook/<name>) and webhook_events.provider. */
  name: string;
  /** Setup checks some apps send as GET (Meta's hub.challenge, X's CRC): their response, or null if this isn't one. */
  handshake?(req: Request): Promise<Response | null>;
  /** True only when the request really comes from the app: a shared secret or a signature over the raw body. */
  verify(req: Request, rawBody: string): Promise<boolean>;
  /** The customer's text message, or null for anything the assistant doesn't answer (groups, photos, edits). */
  parse(body: unknown): ChannelMessage | null;
  /** Sends plain text to the chat. Throws when the app refuses it. */
  send(chatId: string, text: string): Promise<void>;
}

/** Compares secrets in constant time, so response timing reveals nothing about the expected value. */
export async function sameSecret(given: string | null, expected: string | undefined): Promise<boolean> {
  if (!given || !expected) return false;
  const hash = async (s: string) => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  const [a, b] = await Promise.all([hash(given), hash(expected)]);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  return diff === 0;
}

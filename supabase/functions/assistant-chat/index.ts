// Shopping assistant for the website and app (AD-24), using the shared assistant (_shared/assistant/ask.ts).
// Open to visitors (catalogue, delivery, policies); order lookups need the customer's own sign-in.
// Chats are not stored: the apps send the conversation each time. Never log message text.
import { assistantRequestSchema, visitorAddress } from '@toymigo/core';
import { LIMIT_REACHED, UNAVAILABLE, ask, sha256 } from '../_shared/assistant/ask.ts';
import { HttpError, handler, json, parseBody } from '../_shared/http.ts';
import { userClient } from '../_shared/supabase.ts';

/** The signed-in customer's id, or null for a visitor (no token, the public key, or an expired session). */
async function callerId(req: Request): Promise<string | null> {
  const token = req.headers.get('Authorization')?.replace(/^Bearer /, '');
  if (!token) return null;
  const { data } = await userClient(req).auth.getUser(token);
  return data.user?.id ?? null;
}

Deno.serve(handler(async (req) => {
  const { messages } = await parseBody(req, assistantRequestSchema);
  const userId = await callerId(req);
  // Visitors are counted by a daily hash of their address, so no raw address is stored.
  // shortcut: confirm on staging which header carries the client address, by sending a forged x-forwarded-for.
  const day = new Date().toISOString().slice(0, 10);
  const subject = userId ? `user:${userId}` : `visitor:${await sha256(`${day}:${visitorAddress(req.headers.get('cf-connecting-ip'), req.headers.get('x-forwarded-for'))}`)}`;

  const result = await ask({ messages, subject, userDb: userId ? userClient(req) : null, userId });
  if (result.ok) return json({ reply: result.reply });
  if (result.reason === 'limit_reached') throw new HttpError(429, 'limit_reached', LIMIT_REACHED);
  throw new HttpError(503, 'assistant_unavailable', UNAVAILABLE);
}));

// Shopping assistant in chat apps (AD-25): POST /assistant-webhook/<channel>, one adapter per app
// (_shared/assistant/channels). Chat-app customers are visitors: catalogue, delivery and policies,
// no order lookups. The server remembers each chat's last 20 messages for 7 days, keyed by a hash of
// the chat id. Never log message text or chat ids.
import { rememberTurns, storedTurns, withQuestion, type ChannelMessage } from '@toymigo/core';
import { LIMIT_REACHED, UNAVAILABLE, ask, sha256 } from '../_shared/assistant/ask.ts';
import { telegram } from '../_shared/assistant/channels/telegram.ts';
import type { ChannelAdapter } from '../_shared/assistant/channels/types.ts';
import { HttpError, handler, json } from '../_shared/http.ts';
import { adminClient } from '../_shared/supabase.ts';

const CHANNELS: Record<string, ChannelAdapter> = { telegram };

const GREETING = "Hello! I'm ToyMigo's shopping assistant. Ask me about our ride-on toys, prices, delivery or returns. "
  + 'I remember this chat for 7 days; send /new to start afresh. For your orders, sign in on the ToyMigo website or app.';
const TOO_LONG = 'Please keep your question under 1,000 characters.';

async function converse(channel: ChannelAdapter, msg: ChannelMessage) {
  const admin = adminClient();
  const key = await sha256(`${channel.name}:${msg.chatId}`);
  const conversation = admin.from('assistant_conversations');
  if (/^\/(start|new)\b/.test(msg.text)) {
    const { error } = await conversation.delete().eq('channel', channel.name).eq('conversation_key', key);
    if (error) throw error;
    return channel.send(msg.chatId, GREETING);
  }
  if (msg.text.length > 1000) return channel.send(msg.chatId, TOO_LONG);

  const { data: row, error } = await conversation.select('turns, updated_at')
    .eq('channel', channel.name).eq('conversation_key', key).maybeSingle();
  if (error) throw error;
  const history = storedTurns(row, new Date());
  const result = await ask({ messages: withQuestion(history, msg.text), subject: `${channel.name}:${key}`, userDb: null, userId: null });
  if (!result.ok) return channel.send(msg.chatId, result.reason === 'limit_reached' ? LIMIT_REACHED : UNAVAILABLE);

  await channel.send(msg.chatId, result.reply);
  // shortcut: two messages from one chat answered at the same moment are last-write-wins, so one exchange may be
  // forgotten; queue per chat if customers notice.
  const { error: saveError } = await admin.from('assistant_conversations').upsert({
    channel: channel.name, conversation_key: key, turns: rememberTurns(history, msg.text, result.reply),
    updated_at: new Date().toISOString(),
  });
  if (saveError) throw saveError;
}

Deno.serve(handler(async (req) => {
  const name = new URL(req.url).pathname.split('/').filter(Boolean).at(-1) ?? '';
  const channel = Object.hasOwn(CHANNELS, name) ? CHANNELS[name] : undefined;
  if (!channel) throw new HttpError(404, 'unknown_channel', 'Unknown channel.');
  if (req.method === 'GET') {
    const handshake = await channel.handshake?.(req);
    if (handshake) return handshake;
    throw new HttpError(404, 'not_found', 'Not found.');
  }

  const raw = await req.text();
  if (!(await channel.verify(req, raw))) throw new HttpError(401, 'invalid_signature', 'Invalid signature.');
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'invalid_json', 'Request body must be JSON.');
  }
  const msg = channel.parse(body);
  if (!msg) return json({ ok: true, ignored: true });

  // A retried delivery is never answered twice. Store no message content.
  const admin = adminClient();
  const { data: event, error: eventError } = await admin.from('webhook_events')
    .insert({ provider: channel.name, event_id: msg.eventId, payload: {} }).select('id').single();
  if (eventError?.code === '23505') return json({ ok: true, duplicate: true });
  if (eventError || !event) throw eventError ?? new Error('webhook event not recorded');

  try {
    await converse(channel, msg);
    await admin.from('webhook_events').update({ processed_at: new Date().toISOString(), error: null }).eq('id', event.id);
  } catch (err) {
    const message = err instanceof Error ? err.message : (err as { message?: string })?.message ?? 'unknown';
    await admin.from('webhook_events').update({ error: message }).eq('id', event.id);
    console.error('assistant webhook failed', channel.name, message);
  }
  // 200 even on failure: a retry would only repeat the answer the customer may already have.
  return json({ ok: true });
}));

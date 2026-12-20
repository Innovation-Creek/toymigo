// Chat apps (Telegram now; Messenger, Instagram, X later) for the shopping assistant (AD-25).
// Unlike the website and app, a chat app sends one message at a time, so the server keeps the
// recent conversation: at most ASSISTANT_MEMORY.turns messages, forgotten after ASSISTANT_MEMORY.days.
import { z } from 'zod';
import { ASSISTANT_REPLY_MAX, type AssistantTurn } from './assistant.ts';

export const ASSISTANT_MEMORY = { turns: 20, days: 7 } as const;

const storedTurnSchema = z.discriminatedUnion('role', [
  z.object({ role: z.literal('user'), content: z.string().min(1).max(1000) }),
  z.object({ role: z.literal('assistant'), content: z.string().min(1).max(ASSISTANT_REPLY_MAX) }),
]);

/** A remembered conversation as stored, or [] when there is none, it is too old or it doesn't parse. */
export function storedTurns(row: { turns: unknown; updated_at: string } | null, now: Date): AssistantTurn[] {
  if (!row || now.getTime() - new Date(row.updated_at).getTime() > ASSISTANT_MEMORY.days * 86_400_000) return [];
  const parsed = z.array(storedTurnSchema).safeParse(row.turns);
  return parsed.success ? parsed.data : [];
}

/** The conversation after one more question and answer, trimmed to the memory limit (always question-first). */
export function rememberTurns(history: AssistantTurn[], question: string, reply: string): AssistantTurn[] {
  const turns: AssistantTurn[] = [...history, { role: 'user', content: question }, { role: 'assistant', content: reply }];
  const kept = turns.slice(-ASSISTANT_MEMORY.turns);
  return kept[0]?.role === 'assistant' ? kept.slice(1) : kept;
}

/** The messages to send for a new question: as much remembered conversation as fits the 20-message request. */
export function withQuestion(history: AssistantTurn[], question: string): AssistantTurn[] {
  const kept = history.slice(-(ASSISTANT_MEMORY.turns - 2));
  return [...(kept[0]?.role === 'assistant' ? kept.slice(1) : kept), { role: 'user', content: question }];
}

/** An incoming chat-app message, in the shape every channel adapter produces. */
export interface ChannelMessage {
  /** Unique per delivery, for webhook_events: a retried delivery repeats it. */
  eventId: string;
  /** Where to send the answer. Never stored as is. */
  chatId: string;
  text: string;
}

const telegramUpdateSchema = z.object({
  update_id: z.number().int(),
  message: z.object({
    chat: z.object({ id: z.number().int(), type: z.string() }),
    text: z.string().optional(),
  }).optional(),
});

/** A private text message from a Telegram update, or null for anything the assistant doesn't answer. */
export function telegramMessage(update: unknown): ChannelMessage | null {
  const parsed = telegramUpdateSchema.safeParse(update);
  const message = parsed.success ? parsed.data.message : undefined;
  const text = message?.text?.trim();
  if (!parsed.success || !message || message.chat.type !== 'private' || !text) return null;
  return { eventId: String(parsed.data.update_id), chatId: String(message.chat.id), text };
}

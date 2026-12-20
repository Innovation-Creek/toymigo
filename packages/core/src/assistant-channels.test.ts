import { describe, expect, it } from 'vitest';
import { assistantRequestSchema, type AssistantTurn } from './assistant.ts';
import { ASSISTANT_MEMORY, rememberTurns, storedTurns, telegramMessage, withQuestion } from './assistant-channels.ts';

const user = (content: string): AssistantTurn => ({ role: 'user', content });
const bot = (content: string): AssistantTurn => ({ role: 'assistant', content });

describe('rememberTurns', () => {
  it('adds the question and the answer to the conversation', () => {
    expect(rememberTurns([user('Hi'), bot('Hello!')], 'Delivery to Tamale?', 'GH₵ 80.00')).toEqual(
      [user('Hi'), bot('Hello!'), user('Delivery to Tamale?'), bot('GH₵ 80.00')]);
  });
  it('keeps only the most recent messages, starting with a question', () => {
    let turns: AssistantTurn[] = [];
    for (let i = 0; i < 15; i++) turns = rememberTurns(turns, `q${i}`, `a${i}`);
    expect(turns).toHaveLength(ASSISTANT_MEMORY.turns);
    expect(turns[0]).toEqual(user('q5'));
    expect(turns.at(-1)).toEqual(bot('a14'));
  });
});

describe('withQuestion', () => {
  it('sends a full memory plus the new question within the request limit', () => {
    let turns: AssistantTurn[] = [];
    for (let i = 0; i < 15; i++) turns = rememberTurns(turns, `q${i}`, `a${i}`);
    const messages = withQuestion(turns, 'next');
    expect(assistantRequestSchema.safeParse({ messages }).success).toBe(true);
    expect(messages.at(-1)).toEqual(user('next'));
  });
  it('sends just the question when nothing is remembered', () => {
    expect(withQuestion([], 'Hi')).toEqual([user('Hi')]);
  });
});

describe('storedTurns', () => {
  const now = new Date('2026-12-20T12:00:00Z');
  it('returns a recent conversation', () => {
    expect(storedTurns({ turns: [user('Hi'), bot('Hello!')], updated_at: '2026-12-19T12:00:00Z' }, now)).toEqual([user('Hi'), bot('Hello!')]);
  });
  it('forgets a conversation older than the memory window', () => {
    expect(storedTurns({ turns: [user('Hi'), bot('Hello!')], updated_at: '2026-12-12T11:59:00Z' }, now)).toEqual([]);
  });
  it('starts fresh when there is no conversation or it is damaged', () => {
    expect(storedTurns(null, now)).toEqual([]);
    expect(storedTurns({ turns: [{ role: 'system', content: 'x' }], updated_at: '2026-12-20T11:00:00Z' }, now)).toEqual([]);
  });
});

describe('telegramMessage', () => {
  const update = (message: Record<string, unknown>) => ({ update_id: 901, message: { message_id: 5, chat: { id: 4242, type: 'private' }, ...message } });
  it('reads a private text message', () => {
    expect(telegramMessage(update({ text: ' Do you deliver to Ho? ' }))).toEqual({ eventId: '901', chatId: '4242', text: 'Do you deliver to Ho?' });
  });
  it('ignores group chats, non-text messages and other updates', () => {
    expect(telegramMessage({ update_id: 1, message: { message_id: 1, chat: { id: -5, type: 'group' }, text: 'hi' } })).toBeNull();
    expect(telegramMessage(update({ photo: [{ file_id: 'x' }] }))).toBeNull();
    expect(telegramMessage({ update_id: 2, edited_message: {} })).toBeNull();
    expect(telegramMessage('nonsense')).toBeNull();
  });
});

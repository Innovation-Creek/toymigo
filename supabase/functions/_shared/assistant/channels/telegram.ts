// Telegram bot (AD-25). Telegram sends each update to /assistant-webhook/telegram with the secret_token
// given to setWebhook in X-Telegram-Bot-Api-Secret-Token; see docs/assistant-channels.md for setup.
import { telegramMessage } from '@toymigo/core';
import { sameSecret, type ChannelAdapter } from './types.ts';

export const telegram: ChannelAdapter = {
  name: 'telegram',
  verify: (req) => sameSecret(req.headers.get('x-telegram-bot-api-secret-token'), Deno.env.get('TELEGRAM_WEBHOOK_SECRET')),
  parse: telegramMessage,
  async send(chatId, text) {
    const token = Deno.env.get('TELEGRAM_BOT_TOKEN');
    if (!token) throw new Error('Missing env TELEGRAM_BOT_TOKEN');
    // TELEGRAM_API_BASE is only for local tests against a fake API.
    const base = Deno.env.get('TELEGRAM_API_BASE') || 'https://api.telegram.org';
    const res = await fetch(`${base}/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    await res.body?.cancel();
    // The URL holds the bot token: report the status only.
    if (!res.ok) throw new Error(`telegram sendMessage failed: ${res.status}`);
  },
};

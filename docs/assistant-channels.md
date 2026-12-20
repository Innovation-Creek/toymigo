# Shopping assistant in chat apps (AD-25)

Customers can ask "Ask ToyMigo" in chat apps as well as on the website and app. Every chat app goes
through one Edge Function, `assistant-webhook`, at `/functions/v1/assistant-webhook/<channel>`, and the
same assistant (`_shared/assistant/ask.ts`): same AI provider, read-only tools, daily limits and cap.

What differs from the website and app:

- **Customers are visitors.** The assistant can't look up orders; it asks them to sign in on the website or app.
- **The server remembers the chat.** Chat apps send one message at a time, so `assistant_conversations` keeps
  each chat's last 20 messages for 7 days, keyed by a hash of the chat id. `/new` (or `/start`) clears it, and a
  daily job (`assistant-forget`) deletes conversations older than 7 days. The privacy notice says so.
- **Deliveries are idempotent.** Each one is recorded in `webhook_events` (no content), so a retry isn't answered twice.

## Telegram

1. In Telegram, message **@BotFather**, send `/newbot`, and follow the steps. It gives you the bot token.
   Optionally set the bot's description and profile picture there too.
2. Make a webhook secret (32+ random characters, e.g. `openssl rand -hex 32`) and store both as function secrets:
   `supabase secrets set TELEGRAM_BOT_TOKEN=<token> TELEGRAM_WEBHOOK_SECRET=<secret>`
3. Deploy: `supabase functions deploy assistant-webhook`
4. Point Telegram at it (run once from your own machine; the token and secret never go in the repo):
   ```bash
   curl "https://api.telegram.org/bot<token>/setWebhook" \
     -d "url=https://<project-ref>.supabase.co/functions/v1/assistant-webhook/telegram" \
     -d "secret_token=<secret>" -d 'allowed_updates=["message"]'
   ```
5. Open the bot in Telegram, send `/start`, then ask a question. Check `getWebhookInfo` if nothing comes back.

The bot answers private chats only; groups, photos and edits are ignored. Locally, `pnpm functions` with the
two variables in `supabase/functions/.env` serves the webhook, but Telegram can only reach a public URL.

## Adding another chat app

1. Write an adapter in `supabase/functions/_shared/assistant/channels/<name>.ts` implementing `ChannelAdapter`
   (`types.ts`): `verify` (secret or signature over the raw body; use `sameSecret` or an HMAC check),
   `parse` (to a `ChannelMessage`; put the parsing in `packages/core` with unit tests, like `telegramMessage`),
   `send`, and `handshake` if the app checks the URL with a GET.
2. List it in `CHANNELS` in `supabase/functions/assistant-webhook/index.ts`.
3. Add a migration allowing the name in `webhook_events.provider`, with a pgTAP test.
4. Add its secrets to `supabase/functions/.env.example`, update the privacy notice, and add a decision to `docs/decisions.md`.

Notes for the likely next ones (check each platform's current docs when building):

- **Facebook Messenger and Instagram** use Meta's webhooks: a GET handshake (`hub.mode`, `hub.verify_token`,
  reply with `hub.challenge`), an `X-Hub-Signature-256` HMAC-SHA256 of the body with the app secret, and the
  Send API with a page access token. Businesses may only reply within 24 hours of the customer's last message,
  which suits the assistant. Both need a Meta app and review.
- **X (Twitter)** direct messages need a paid API tier, a CRC GET handshake (HMAC-SHA256 of `crc_token`) and a
  signed webhook. Check the cost before committing to it.

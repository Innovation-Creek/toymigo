// The shopping assistant's answer to a conversation (AD-24), shared by every channel: the website and app
// (assistant-chat) and chat apps (assistant-webhook). Never log message text.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { ASSISTANT_REPLY_MAX, assistantSystemPrompt, pageText, type AssistantTurn } from '@toymigo/core';
import { adminClient } from '../supabase.ts';
import { ProviderError, providerFromEnv } from './providers.ts';
import { TOOLS, runTool, type ToolContext } from './tools.ts';

const KNOWLEDGE_PAGES = ['about', 'delivery', 'help', 'returns', 'terms'];
export const UNAVAILABLE = 'The assistant is resting right now. Please call or WhatsApp us, or try again later.';
export const LIMIT_REACHED = "You've reached today's limit for the assistant. Please call or WhatsApp us, or come back tomorrow.";

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

async function knowledge(db: SupabaseClient) {
  const [pages, faqs, settings] = await Promise.all([
    db.from('pages').select('slug, title, blocks').in('slug', KNOWLEDGE_PAGES).order('slug'),
    db.from('faqs').select('question, answer').eq('is_active', true).order('group_name').order('sort_order'),
    db.from('site_settings').select('key, value').in('key', ['company_name', 'support_phone']),
  ]);
  const failed = pages.error ?? faqs.error ?? settings.error;
  if (failed) throw new Error(failed.message);
  const s = Object.fromEntries((settings.data ?? []).map((r) => [r.key, r.value]));
  return assistantSystemPrompt({
    companyName: typeof s.company_name === 'string' ? s.company_name : null,
    supportPhone: typeof s.support_phone === 'string' ? s.support_phone : null,
    pages: (pages.data ?? []).map((p) => ({ slug: p.slug, title: p.title, text: pageText(p.blocks) })),
    faqs: faqs.data ?? [],
  });
}

export type AskResult = { ok: true; reply: string } | { ok: false; reason: 'unavailable' | 'limit_reached' };

/**
 * Answers the conversation for `subject` (who the daily limit counts: user:<id>, visitor:<hash>, telegram:<hash>).
 * userDb/userId are the signed-in customer's, for order lookups; null for visitors and chat apps.
 */
export async function ask(input: {
  messages: AssistantTurn[]; subject: string; userDb: SupabaseClient | null; userId: string | null;
}): Promise<AskResult> {
  const provider = providerFromEnv((name) => Deno.env.get(name));
  if (!provider) return { ok: false, reason: 'unavailable' };

  const limit = Number(Deno.env.get('ASSISTANT_DAILY_LIMIT') ?? '40');
  // Everyone together, on every channel: the hard ceiling on a day's API spend.
  const cap = Number(Deno.env.get('ASSISTANT_DAILY_CAP') ?? '3000');
  const { data: allowed, error: quotaError } = await adminClient().rpc('assistant_take_quota', { p_subject: input.subject, p_limit: limit, p_daily_cap: cap });
  if (quotaError) throw quotaError;
  if (allowed !== true) return { ok: false, reason: 'limit_reached' };

  const ctx: ToolContext = {
    publicDb: createClient(Deno.env.get('SUPABASE_URL') ?? '', Deno.env.get('SUPABASE_ANON_KEY') ?? '', { auth: { persistSession: false } }),
    userDb: input.userDb,
    userId: input.userId,
    siteUrl: Deno.env.get('PUBLIC_SITE_URL') ?? 'http://localhost:3000',
  };
  const system = await knowledge(ctx.publicDb);
  try {
    const reply = await provider.answer(system, input.messages, TOOLS, (name, args) => runTool(ctx, name, args));
    if (reply === null) console.error('assistant: tool rounds exhausted');
    const text = reply?.slice(0, ASSISTANT_REPLY_MAX);
    return text ? { ok: true, reply: text } : { ok: false, reason: 'unavailable' };
  } catch (err) {
    if (err instanceof ProviderError) {
      console.error('assistant: provider error', err.status ?? '');
      return { ok: false, reason: 'unavailable' };
    }
    throw err;
  }
}

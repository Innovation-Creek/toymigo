// WhatsApp order updates through Meta's Cloud API (AD-26). Settings come from the console
// (site_settings.whatsapp_updates); the access token is a function secret. Never log phone numbers.
import { whatsappConfigSchema, whatsappTemplateMessage, type WhatsappConfig } from '@toymigo/core';
import type { SupabaseClient } from '@supabase/supabase-js';

export type WhatsappResult = { ok: true } | { ok: false; code: string; retry: boolean };

// Meta's "try again later" codes: rate limits, outages, maintenance.
const RETRY = new Set(['130429', '131000', '131016', '131056', '131057']);

/** The saved settings, or null when WhatsApp isn't set up. */
export async function loadWhatsappConfig(admin: SupabaseClient): Promise<WhatsappConfig | null> {
  const { data, error } = await admin.from('site_settings').select('value').eq('key', 'whatsapp_updates').maybeSingle();
  if (error) throw error;
  const config = whatsappConfigSchema.safeParse(data?.value);
  return config.success ? config.data : null;
}

/** Sends one approved template. "ok" means Meta accepted it, not that the phone received it. */
export async function sendWhatsappUpdate(
  config: WhatsappConfig | null, kind: string, phone: string | null | undefined, orderNumber: string,
): Promise<WhatsappResult> {
  const token = Deno.env.get('WHATSAPP_ACCESS_TOKEN');
  if (!phone) return { ok: false, code: 'no_phone', retry: false };
  const message = config && whatsappTemplateMessage(config, kind, phone, orderNumber);
  if (!message) return { ok: false, code: 'not_set_up', retry: false };
  if (!token) return { ok: false, code: 'no_token', retry: false };
  // WHATSAPP_API_BASE is only for local tests against a fake API.
  const base = Deno.env.get('WHATSAPP_API_BASE') || 'https://graph.facebook.com/v27.0';
  try {
    const res = await fetch(`${base}/${config.phoneNumberId}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(message),
      signal: AbortSignal.timeout(10_000),
    });
    const body = await res.json().catch(() => null) as { error?: { code?: number } } | null;
    if (res.ok) return { ok: true };
    const code = String(body?.error?.code ?? `http ${res.status}`);
    return { ok: false, code, retry: res.status === 429 || res.status >= 500 || RETRY.has(code) };
  } catch (err) {
    console.error('whatsapp request failed', err instanceof Error ? err.name : 'unknown');
    return { ok: false, code: 'network', retry: true };
  }
}

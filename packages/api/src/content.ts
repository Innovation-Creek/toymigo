import { whatsappChatUrl } from '@toymigo/core';
import { z } from 'zod';
import { maybe, must, type Client } from './client.ts';

export async function getHome(client: Client) {
  const [sections, announcements] = await Promise.all([
    client.from('home_sections').select('id, kind, title, config').order('sort_order'),
    client.from('announcements').select('id, message, link_url').order('created_at', { ascending: false }).limit(1),
  ]);
  return { sections: must(sections), announcement: must(announcements)[0] ?? null };
}

export async function getPage(client: Client, slug: string) {
  return maybe(await client.from('pages').select('slug, title, blocks, seo_description, updated_at').eq('slug', slug).maybeSingle());
}

export async function listPublishedPageSlugs(client: Client) {
  return must(await client.from('pages').select('slug, updated_at'));
}

export async function listFaqs(client: Client, group?: string) {
  let q = client.from('faqs').select('id, group_name, question, answer').order('sort_order');
  if (group) q = q.eq('group_name', group);
  return must(await q);
}

export async function getPublicSettings(client: Client) {
  const rows = must(await client.from('site_settings').select('key, value'));
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

const previewPageSchema = z.object({
  slug: z.string(), title: z.string(), blocks: z.unknown(), seo_description: z.string().nullable(),
  status: z.string(), updated_at: z.string(),
});

/** A draft page for a console-signed preview token; null when the link is expired or invalid. */
export async function getPagePreview(client: Client, token: string) {
  const { data, error } = await client.functions.invoke('content-preview', { body: { token } });
  if (error) {
    // 401 expired/forged, 404 deleted: show "expired". Anything else is an outage, so surface it.
    const status = (error as { context?: { status?: number } }).context?.status;
    if (status === 401 || status === 404) return null;
    throw new Error('Preview could not be loaded', { cause: error });
  }
  const parsed = z.object({ page: previewPageSchema }).safeParse(data);
  return parsed.success ? parsed.data.page : null;
}

const text = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);

/** Support contacts from getPublicSettings(), for footers and help screens. */
export function toContacts(settings: Record<string, unknown>) {
  const supportPhone = text(settings.support_phone);
  return { companyName: text(settings.company_name), supportPhone, supportEmail: text(settings.support_email), whatsappUrl: whatsappChatUrl(supportPhone) };
}

/** Whether checkout offers WhatsApp order updates (AD-26). */
export const offersWhatsappUpdates = (settings: Record<string, unknown>) => settings.whatsapp_updates_enabled === true;

/** Published banners for one placement, inside their dates (RLS filters drafts and dates). */
export async function listBanners(client: Client, placement: string) {
  return must(await client.from('banners')
    .select('id, title, alt, link_url, image_mobile_path, image_desktop_path')
    .eq('placement', placement).order('sort_order'));
}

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

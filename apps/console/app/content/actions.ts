'use server';
import { pageBlocksSchema } from '@toymigo/core';
import type { Json } from '@toymigo/core/database';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { accraTime, BANNER_PLACEMENTS, contentStatus, fields, slugify, withSchedule } from '@/lib/form';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import { dropImages, isUploaded, putImage } from '@/lib/storage';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/content', 'layout');
  await revalidateStorefront(['content', 'catalogue']);
  return { ok: true };
};
const status = z.enum(['draft', 'published', 'archived']);
const link = z.string().trim().max(300).regex(/^(\/|https:\/\/)\S*$/, 'Links start with / or https://');

export async function saveAnnouncement(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({ id: z.guid().optional(), message: z.string().trim().min(1).max(200), linkUrl: link.optional(), startsAt: accraTime.optional(), endsAt: accraTime.optional(), status })
    .safeParse(fields(form));
  if (!input.success) return { error: 'Write a message up to 200 characters; links start with / or https://.' };
  const { id, message, linkUrl, startsAt, endsAt, status: s } = input.data;
  if (startsAt && endsAt && endsAt <= startsAt) return { error: 'The end must be after the start.' };
  const row = { message, link_url: linkUrl ?? null, starts_at: startsAt ?? null, ends_at: endsAt ?? null, status: s };
  const { error } = id ? await client.from('announcements').update(row).eq('id', id) : await client.from('announcements').insert(row);
  return error ? { error: 'Could not save.' } : done();
}

// ---- home composer ----
// Only kinds the apps render today are offered; the others in home_section_kind wait for their renderers.
const HOME_KINDS = ['hero_carousel', 'category_tiles', 'product_rail'] as const;
const NEW_SECTION_TITLE = { hero_carousel: 'Hero banners', category_tiles: 'Shop by ride', product_rail: 'New rail' } as const;

export async function saveSection(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({
    id: z.guid(), title: z.string().trim().max(120).optional(), sortOrder: z.coerce.number().int().min(0).max(999), status,
    collectionSlug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).optional(), limit: z.coerce.number().int().min(1).max(24).optional(),
  }).safeParse(fields(form));
  if (!input.success) return { error: 'Check the position and settings.' };
  const { id, title, sortOrder, status: s, collectionSlug, limit } = input.data;
  const { data: section } = await client.from('home_sections').select('kind, config').eq('id', id).single();
  if (!section) return { error: 'Section not found.' };
  if (section.kind === 'product_rail' && !collectionSlug) return { error: 'Pick the collection this rail shows.' };
  const config: Json = section.kind === 'product_rail'
    ? { ...(section.config as { [key: string]: Json | undefined }), collectionSlug, limit: limit ?? 8 } : section.config;
  const { error } = await client.from('home_sections').update({ title: title ?? null, sort_order: sortOrder, status: s, config }).eq('id', id);
  return error ? { error: 'Could not save the section.' } : done();
}

export async function addSection(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const kind = z.enum(HOME_KINDS).safeParse(form.get('kind'));
  if (!kind.success) return { error: 'Pick a section type.' };
  const { data: last } = await client.from('home_sections').select('sort_order').order('sort_order', { ascending: false }).limit(1);
  const { error } = await client.from('home_sections').insert({
    kind: kind.data, title: NEW_SECTION_TITLE[kind.data], status: 'draft',
    sort_order: (last?.[0]?.sort_order ?? 0) + 1, config: {},
  });
  return error ? { error: 'Could not add the section.' } : done();
}

// ---- pages ----
export async function createPage(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const title = z.string().trim().min(1).max(120).safeParse(form.get('title'));
  if (!title.success) return { error: 'Enter a title.' };
  const slug = slugify(String(form.get('slug') || title.data));
  if (!slug) return { error: 'Enter a web address made of letters and numbers.' };
  const { data, error } = await client.from('pages').insert({ slug, title: title.data, status: 'draft', blocks: [] }).select('id').single();
  if (error || !data) return { error: error?.code === '23505' ? `A page at /info/${slug} already exists.` : 'Could not create the page.' };
  revalidatePath('/content', 'layout');
  redirect(`/content/pages/${data.id}`);
}

const pageInput = z.object({
  id: z.guid(), title: z.string().trim().min(1).max(120), seoDescription: z.string().trim().max(300).optional(),
  status: contentStatus, publishAt: accraTime.optional(), blocks: z.string().max(400_000),
});

/** Blocks arrive as JSON from the editor and are checked against the shared block schema before saving. */
export async function savePage(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = pageInput.safeParse(fields(form));
  if (!input.success) return { error: 'Check the title and summary (300 characters at most).' };
  const schedule = withSchedule(input.data);
  if (!schedule) return { error: 'Pick a publish time for a scheduled page.' };
  let raw: unknown;
  try { raw = JSON.parse(input.data.blocks); } catch { return { error: 'The page content could not be read. Reload and try again.' }; }
  const blocks = pageBlocksSchema.safeParse(raw);
  if (!blocks.success) return { error: `A block is incomplete: ${blocks.error.issues[0]?.message ?? 'check each block'}.` };
  const { error } = await client.from('pages').update({
    title: input.data.title, seo_description: input.data.seoDescription ?? null, blocks: blocks.data, ...schedule,
  }).eq('id', input.data.id);
  return error ? { error: 'Could not save the page.' } : done();
}

/** Puts a page's title, summary and blocks back as they were in a revision; status is left alone. */
export async function restoreRevision(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const id = z.guid().safeParse(form.get('revisionId'));
  if (!id.success) return { error: 'Invalid request.' };
  const { data: rev } = await client.from('content_revisions').select('entity_id, snapshot').eq('id', id.data).eq('entity_type', 'pages').single();
  const snap = z.object({ title: z.string(), seo_description: z.string().nullable(), blocks: pageBlocksSchema }).safeParse(rev?.snapshot);
  if (!rev || !snap.success) return { error: 'That revision cannot be restored.' };
  const { error } = await client.from('pages').update({ title: snap.data.title, seo_description: snap.data.seo_description, blocks: snap.data.blocks }).eq('id', rev.entity_id);
  return error ? { error: 'Could not restore.' } : done();
}

// ---- FAQs (shown by FAQ blocks on pages) ----
export async function saveFaq(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({
    id: z.guid().optional(), group: z.string().trim().min(1).max(80), question: z.string().trim().min(1).max(300),
    answer: z.string().trim().min(1).max(4000), sortOrder: z.coerce.number().int().min(0).max(999), active: z.literal('on').optional(),
  }).safeParse(fields(form));
  if (!input.success) return { error: 'Fill in the group, question and answer.' };
  const { id, group, question, answer, sortOrder, active } = input.data;
  const row = { group_name: group, question, answer, sort_order: sortOrder, is_active: id ? !!active : true };
  const { error } = id ? await client.from('faqs').update(row).eq('id', id) : await client.from('faqs').insert(row);
  return error ? { error: 'Could not save the FAQ.' } : done();
}

// ---- banners (home hero carousel) ----
const bannerInput = z.object({
  id: z.guid().optional(), placement: z.enum(Object.keys(BANNER_PLACEMENTS) as [keyof typeof BANNER_PLACEMENTS]),
  title: z.string().trim().max(120).optional(), alt: z.string().trim().min(1).max(200), linkUrl: link.optional(),
  sortOrder: z.coerce.number().int().min(0).max(999), startsAt: accraTime.optional(), endsAt: accraTime.optional(), status,
});

export async function saveBanner(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = bannerInput.safeParse(fields(form));
  if (!input.success) return { error: 'Describe the image (alt text) and give a position; links start with / or https://.' };
  const { id, placement, title, alt, linkUrl, sortOrder, startsAt, endsAt, status: s } = input.data;
  if (startsAt && endsAt && endsAt <= startsAt) return { error: 'The end must be after the start.' };
  const mobile = form.get('imageMobile');
  const desktop = form.get('imageDesktop');
  if (!id && !isUploaded(mobile)) return { error: 'Choose the phone-size image.' };

  const { data: old } = id ? await client.from('banners').select('image_mobile_path, image_desktop_path').eq('id', id).single() : { data: null };
  if (id && !old) return { error: 'Banner not found.' };
  const uploaded: string[] = [];
  const upload = async (file: FormDataEntryValue | null, size: string) => {
    if (!isUploaded(file)) return undefined;
    const up = await putImage(client, 'content-media', `banner-${placement}-${size}`, file);
    if ('error' in up) throw new Error(up.error);
    uploaded.push(up.path);
    return up.path;
  };
  let mobilePath: string | undefined, desktopPath: string | undefined;
  try {
    mobilePath = await upload(mobile, 'mobile');
    desktopPath = await upload(desktop, 'desktop');
  } catch (e) {
    await dropImages(client, 'content-media', uploaded);
    return { error: `Sorry, ${e instanceof Error ? e.message : 'the image upload failed.'}` };
  }
  const row = {
    placement, title: title ?? null, alt, link_url: linkUrl ?? null, sort_order: sortOrder,
    starts_at: startsAt ?? null, ends_at: endsAt ?? null, status: s,
    ...(mobilePath && { image_mobile_path: mobilePath }), ...(desktopPath && { image_desktop_path: desktopPath }),
  };
  const { error } = id ? await client.from('banners').update(row).eq('id', id)
    : await client.from('banners').insert({ ...row, image_mobile_path: mobilePath ?? '' });
  if (error) {
    await dropImages(client, 'content-media', uploaded);
    return { error: 'Could not save the banner.' };
  }
  await dropImages(client, 'content-media', [mobilePath && old?.image_mobile_path, desktopPath && old?.image_desktop_path]);
  return done();
}

export async function clearBannerDesktop(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const id = z.guid().safeParse(form.get('id'));
  if (!id.success) return { error: 'Invalid request.' };
  const { data: old } = await client.from('banners').select('image_desktop_path').eq('id', id.data).single();
  const { error } = await client.from('banners').update({ image_desktop_path: null }).eq('id', id.data);
  if (error) return { error: 'Could not remove the image.' };
  await dropImages(client, 'content-media', [old?.image_desktop_path]);
  return done();
}

export async function removeBanner(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const id = z.guid().safeParse(form.get('id'));
  if (!id.success) return { error: 'Invalid request.' };
  const { data: b, error } = await client.from('banners').delete().eq('id', id.data).select('image_mobile_path, image_desktop_path').single();
  if (error || !b) return { error: 'Could not remove the banner.' };
  await dropImages(client, 'content-media', [b.image_mobile_path, b.image_desktop_path]);
  return done();
}

'use server';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/content');
  await revalidateStorefront(['content']);
  return { ok: true };
};
const status = z.enum(['draft', 'published', 'archived']);

export async function saveAnnouncement(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({ id: z.guid().optional(), message: z.string().trim().min(1).max(200), status }).safeParse(Object.fromEntries([...form].filter(([, v]) => v !== '')));
  if (!input.success) return { error: 'Write a message up to 200 characters.' };
  const { id, ...row } = input.data;
  const { error } = id ? await client.from('announcements').update(row).eq('id', id) : await client.from('announcements').insert(row);
  return error ? { error: 'Could not save.' } : done();
}

/** Simple editor: one rich-text block of paragraphs. Full block editor comes with Tiptap. */
export async function savePage(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({ id: z.guid(), title: z.string().trim().min(1).max(120), body: z.string().trim().max(10000), status }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Check the title and text.' };
  const paragraphs = input.data.body.split(/\n{2,}/).filter(Boolean).map((t) => ({ type: 'paragraph', content: [{ type: 'text', text: t }] }));
  const blocks = [{ id: 'b1', type: 'rich_text', props: { doc: { type: 'doc', content: paragraphs } } }];
  const { error } = await client.from('pages').update({ title: input.data.title, blocks, status: input.data.status }).eq('id', input.data.id);
  return error ? { error: 'Could not save.' } : done();
}

export async function setSectionStatus(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('content_editor');
  const input = z.object({ id: z.guid(), status }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Invalid request.' };
  const { error } = await client.from('home_sections').update({ status: input.data.status }).eq('id', input.data.id);
  return error ? { error: 'Could not save.' } : done();
}

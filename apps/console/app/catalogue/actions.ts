'use server';
import { toPesewas } from '@toymigo/core';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/catalogue');
  await revalidateStorefront(['catalogue']);
  return { ok: true };
};
const cedis = (v: FormDataEntryValue | null) => { try { return toPesewas(String(v ?? '')); } catch { return null; } };

export async function updatePrice(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const id = z.guid().safeParse(form.get('variantId'));
  const price = cedis(form.get('price'));
  if (!id.success || price === null) return { error: 'Enter a price like 4500.00' };
  const { error } = await client.from('product_variants').update({ price_pesewas: price }).eq('id', id.data);
  return error ? { error: 'Could not save the price.' } : done();
}

const stockInput = z.object({
  variantId: z.guid(), quantity: z.coerce.number().int().refine((n) => n !== 0 && Math.abs(n) <= 1000),
  reason: z.enum(['restock', 'correction', 'return']), note: z.string().trim().max(200).optional(),
});

/** Stock moves only through adjust_stock → inventory_movements (CLAUDE.md rule 9). */
export async function adjustStock(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = stockInput.safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Enter a non-zero quantity (negative only for corrections).' };
  if (input.data.reason !== 'correction' && input.data.quantity < 0) return { error: 'Only corrections can remove stock.' };
  const { error } = await client.rpc('adjust_stock', {
    p_variant_id: input.data.variantId, p_quantity: input.data.quantity, p_reason: input.data.reason, p_note: input.data.note ?? '',
  });
  return error ? { error: error.message.includes('check') ? 'That would make stock negative.' : 'Could not adjust stock.' } : done();
}

export async function setProductStatus(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ productId: z.guid(), status: z.enum(['draft', 'published', 'archived']) }).safeParse(Object.fromEntries(form));
  if (!input.success) return { error: 'Invalid request.' };
  const { error } = await client.from('products').update({ status: input.data.status }).eq('id', input.data.productId);
  return error ? { error: 'Could not change the status.' } : done();
}

const newProduct = z.object({
  name: z.string().trim().min(2).max(120), model: z.string().trim().max(40).optional(),
  categoryId: z.guid(), sku: z.string().trim().min(2).max(64), colour: z.string().trim().max(40).optional(),
  weightKg: z.coerce.number().positive().max(200), longestCm: z.coerce.number().int().positive().max(300),
  alt: z.string().trim().max(200).optional(),
});

export async function createProduct(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = newProduct.safeParse(Object.fromEntries([...form].filter(([, v]) => v !== '')));
  const price = cedis(form.get('price'));
  if (!input.success || price === null) return { error: 'Check the required fields.' };
  const p = input.data;
  const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const { data: product, error } = await client.from('products')
    .insert({ slug, name: p.name, status: 'draft', specs: p.model ? { model: p.model } : {} }).select('id').single();
  if (error || !product) return { error: error?.code === '23505' ? 'A product with that name already exists.' : 'Could not create the product.' };
  const steps = await Promise.all([
    client.from('product_categories').insert({ product_id: product.id, category_id: p.categoryId }),
    client.from('product_variants').insert({ product_id: product.id, sku: p.sku, colour: p.colour ?? null, price_pesewas: price,
      weight_grams: Math.round(p.weightKg * 1000), length_cm: p.longestCm }),
  ]);
  if (steps.some((s) => s.error)) return { error: 'Product saved, but the variant or category failed. Check the SKU is unique.' };

  const image = form.get('image');
  if (image instanceof File && image.size > 0) {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(image.type) || image.size > 5 * 1024 * 1024) return { error: 'Images must be JPG, PNG or WebP under 5 MB.' };
    const path = `${slug}-${crypto.randomUUID().slice(0, 8)}.${image.type.split('/')[1]}`;
    const up = await client.storage.from('product-media').upload(path, image, { contentType: image.type });
    if (up.error) return { error: 'Product saved, but the image upload failed.' };
    await client.from('product_media').insert({ product_id: product.id, storage_path: path, alt: p.alt ?? p.name });
  }
  return done();
}

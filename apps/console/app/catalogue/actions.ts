'use server';
import { markdownToDoc, richDocSchema } from '@toymigo/core';
import type { Json } from '@toymigo/core/database';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { accraTime, cedis, contentStatus, fields, slugify, withSchedule } from '@/lib/form';
import { requireStaff, revalidateStorefront } from '@/lib/staff';
import { dropImages, isFile, putImage } from '@/lib/storage';
import type { ActionState } from '../orders/actions';

const done = async (): Promise<ActionState> => {
  revalidatePath('/catalogue', 'layout');
  await revalidateStorefront(['catalogue']);
  return { ok: true };
};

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
  const slug = slugify(p.name);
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
    const err = await uploadImage(client, product.id, slug, image, p.alt ?? p.name, 0);
    if (err) return { error: `Product saved, but ${err}` };
  }
  await done();
  redirect(`/catalogue/${product.id}`);
}

type Client = Awaited<ReturnType<typeof requireStaff>>['client'];

/** Returns an error message, or null when the photo is stored and listed. */
async function uploadImage(client: Client, productId: string, slug: string, image: File, alt: string, sortOrder: number) {
  const up = await putImage(client, 'product-media', slug, image);
  if ('error' in up) return up.error;
  const { path } = up;
  const row = await client.from('product_media').insert({ product_id: productId, storage_path: path, alt, sort_order: sortOrder });
  if (row.error) {
    await client.storage.from('product-media').remove([path]);
    return 'the photo could not be saved.';
  }
  return null;
}

// ---- product editor ----
const num = (max: number) => z.coerce.number().positive().max(max).optional();
const productInput = z.object({
  productId: z.guid(), name: z.string().trim().min(2).max(120), brandId: z.guid().optional(),
  status: contentStatus, publishAt: accraTime.optional(), featured: z.literal('on').optional(),
  description: z.string().max(20000).optional(),
  model: z.string().trim().max(40).optional(), seats: z.coerce.number().int().min(1).max(4).optional(),
  battery: z.string().trim().max(40).optional(), motors: z.string().trim().max(40).optional(), drive: z.string().trim().max(60).optional(),
  features: z.string().max(2000).optional(),
  ageMin: z.coerce.number().int().min(0).max(216).optional(), ageMax: z.coerce.number().int().min(0).max(216).optional(),
  riderKg: num(200), batteryVoltage: num(99), chargeHours: num(48), assembly: z.literal('on').optional(),
  safetyNotes: z.string().trim().max(1000).optional(),
});

export async function saveProduct(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = productInput.safeParse(fields(form));
  if (!input.success) return { error: `Check ${input.error.issues.map((i) => i.path.join('.')).join(', ')}.` };
  const p = input.data;
  const schedule = withSchedule(p);
  if (!schedule) return { error: 'Pick a publish time for a scheduled product.' };
  if (p.ageMin !== undefined && p.ageMax !== undefined && p.ageMin > p.ageMax) return { error: 'Age "from" must be below age "to".' };
  const features = (p.features ?? '').split('\n').map((f) => f.trim()).filter(Boolean).slice(0, 12);
  if (features.some((f) => f.length > 60)) return { error: 'Keep each feature under 60 characters.' };
  const description = p.description?.trim() ? markdownToDoc(p.description) : null;
  if (description && !richDocSchema.safeParse(description).success) return { error: 'The description has formatting the apps cannot show.' };

  const { data: current } = await client.from('products').select('specs').eq('id', p.productId).single();
  if (!current) return { error: 'Product not found.' };
  // Spec keys this form doesn't show are kept; blank fields remove their key.
  const edited = { model: p.model, seats: p.seats, battery: p.battery, motors: p.motors, drive: p.drive, features: features.length ? features : undefined };
  const specs = Object.fromEntries(Object.entries({ ...(current.specs as { [key: string]: Json | undefined }), ...edited }).filter(([, v]) => v !== undefined)) as { [key: string]: Json };

  const { error } = await client.from('products').update({
    name: p.name, brand_id: p.brandId ?? null, ...schedule, featured: !!p.featured, description, specs,
    age_min_months: p.ageMin ?? null, age_max_months: p.ageMax ?? null, max_rider_weight_kg: p.riderKg ?? null,
    battery_voltage: p.batteryVoltage ?? null, charge_time_hours: p.chargeHours ?? null,
    assembly_required: !!p.assembly, safety_notes: p.safetyNotes ?? null,
  }).eq('id', p.productId);
  if (error) return { error: 'Could not save the product.' };

  const categoryIds = z.array(z.guid()).safeParse(form.getAll('categoryId'));
  if (!categoryIds.success || !categoryIds.data.length) return { error: 'Product saved. Pick at least one category.' };
  const del = await client.from('product_categories').delete().eq('product_id', p.productId).not('category_id', 'in', `(${categoryIds.data.join(',')})`);
  const add = await client.from('product_categories').upsert(categoryIds.data.map((c) => ({ product_id: p.productId, category_id: c })), { onConflict: 'product_id,category_id', ignoreDuplicates: true });
  if (del.error || add.error) return { error: 'Product saved, but its categories could not be updated.' };
  return done();
}

const variantInput = z.object({
  colour: z.string().trim().max(40).optional(), weightKg: z.coerce.number().positive().max(200),
  lengthCm: z.coerce.number().int().positive().max(300), widthCm: z.coerce.number().int().positive().max(300).optional(),
  heightCm: z.coerce.number().int().positive().max(300).optional(),
});
function variantRow(form: FormData) {
  const input = variantInput.safeParse(fields(form));
  const price = cedis(form.get('price'));
  const compareRaw = String(form.get('compareAt') ?? '').trim();
  const compare = compareRaw ? cedis(compareRaw) : null;
  if (!input.success || price === null || (compareRaw && compare === null)) return { error: 'Check the price, weight and box size.' } as const;
  if (compare !== null && compare <= price) return { error: '"Was" price must be higher than the price.' } as const;
  const v = input.data;
  return { row: { colour: v.colour ?? null, price_pesewas: price, compare_at_pesewas: compare, weight_grams: Math.round(v.weightKg * 1000),
    length_cm: v.lengthCm, width_cm: v.widthCm ?? null, height_cm: v.heightCm ?? null } } as const;
}

export async function saveVariant(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const id = z.guid().safeParse(form.get('variantId'));
  const v = variantRow(form);
  if (!id.success || 'error' in v) return { error: 'error' in v ? v.error : 'Invalid request.' };
  const archived = form.get('archived') === 'on';
  const { error } = await client.from('product_variants').update({ ...v.row, archived_at: archived ? new Date().toISOString() : null }).eq('id', id.data);
  return error ? { error: 'Could not save the variant.' } : done();
}

export async function addVariant(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const productId = z.guid().safeParse(form.get('productId'));
  const sku = z.string().trim().min(2).max(64).safeParse(form.get('sku'));
  const v = variantRow(form);
  if (!productId.success || !sku.success || 'error' in v) return { error: 'error' in v ? v.error : 'Enter a SKU.' };
  // New variants start with no stock; add it with "Apply" so it is recorded in inventory_movements.
  const { error } = await client.from('product_variants').insert({ product_id: productId.data, sku: sku.data, ...v.row });
  return error ? { error: error.code === '23505' ? 'That SKU is already used.' : 'Could not add the variant.' } : done();
}

// ---- photos ----
export async function addPhoto(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ productId: z.guid(), alt: z.string().trim().min(1).max(200) }).safeParse(fields(form));
  const image = form.get('image');
  if (!input.success || !(image instanceof File) || image.size === 0) return { error: 'Choose a photo and describe it.' };
  const { data: p } = await client.from('products').select('slug, product_media(sort_order)').eq('id', input.data.productId).single();
  if (!p) return { error: 'Product not found.' };
  const next = Math.max(-1, ...p.product_media.map((m) => m.sort_order)) + 1;
  const err = await uploadImage(client, input.data.productId, p.slug, image, input.data.alt, next);
  return err ? { error: `Sorry, ${err}` } : done();
}

export async function savePhoto(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ mediaId: z.guid(), alt: z.string().trim().min(1).max(200), sortOrder: z.coerce.number().int().min(0).max(99), variantId: z.guid().optional() }).safeParse(fields(form));
  if (!input.success) return { error: 'Describe the photo and give it a position.' };
  const { error } = await client.from('product_media').update({ alt: input.data.alt, sort_order: input.data.sortOrder, variant_id: input.data.variantId ?? null }).eq('id', input.data.mediaId);
  return error ? { error: 'Could not save the photo.' } : done();
}

export async function removePhoto(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const id = z.guid().safeParse(form.get('mediaId'));
  if (!id.success) return { error: 'Invalid request.' };
  const { data: m, error } = await client.from('product_media').delete().eq('id', id.data).select('storage_path').single();
  if (error || !m) return { error: 'Could not remove the photo.' };
  await dropImages(client, 'product-media', [m.storage_path]);
  return done();
}

// ---- categories ----
export async function saveCategory(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ id: z.guid().optional(), name: z.string().trim().min(1).max(80), sortOrder: z.coerce.number().int().min(0).max(999), active: z.literal('on').optional() }).safeParse(fields(form));
  if (!input.success) return { error: 'Enter a name and a position.' };
  const { id, name, sortOrder, active } = input.data;
  const row = { name, sort_order: sortOrder, is_active: !!active };
  const slug = slugify(name);
  const { error } = id ? await client.from('categories').update(row).eq('id', id) : await client.from('categories').insert({ ...row, slug, is_active: true });
  return error ? { error: error.code === '23505' ? 'A category with that name already exists.' : 'Could not save the category.' } : done();
}

// ---- collections (product rails on Home and page product grids) ----
export async function saveCollection(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ id: z.guid().optional(), name: z.string().trim().min(1).max(80), status: contentStatus, publishAt: accraTime.optional() }).safeParse(fields(form));
  if (!input.success) return { error: 'Enter a name.' };
  const schedule = withSchedule(input.data);
  if (!schedule) return { error: 'Pick a publish time for a scheduled collection.' };
  const { id, name } = input.data;
  const { error } = id ? await client.from('collections').update({ name, ...schedule }).eq('id', id)
    : await client.from('collections').insert({ name, slug: slugify(name), kind: 'manual', ...schedule });
  return error ? { error: error.code === '23505' ? 'A collection with that name already exists.' : 'Could not save the collection.' } : done();
}

export async function addToCollection(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ collectionId: z.guid(), productId: z.guid() }).safeParse(fields(form));
  if (!input.success) return { error: 'Pick a product.' };
  const { data: items } = await client.from('collection_items').select('sort_order').eq('collection_id', input.data.collectionId);
  const next = Math.max(0, ...(items ?? []).map((i) => i.sort_order)) + 1;
  const { error } = await client.from('collection_items').insert({ collection_id: input.data.collectionId, product_id: input.data.productId, sort_order: next });
  return error ? { error: error.code === '23505' ? 'That product is already in this collection.' : 'Could not add the product.' } : done();
}

export async function saveCollectionItem(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ itemId: z.guid(), sortOrder: z.coerce.number().int().min(0).max(999), remove: z.literal('1').optional() }).safeParse(fields(form));
  if (!input.success) return { error: 'Enter a position.' };
  const q = client.from('collection_items');
  const { error } = input.data.remove ? await q.delete().eq('id', input.data.itemId) : await q.update({ sort_order: input.data.sortOrder }).eq('id', input.data.itemId);
  return error ? { error: 'Could not update the collection.' } : done();
}

// ---- brands (product editor's brand picker; logo for a future brand row) ----
export async function saveBrand(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ id: z.guid().optional(), name: z.string().trim().min(1).max(80) }).safeParse(fields(form));
  if (!input.success) return { error: 'Enter a brand name.' };
  const { id, name } = input.data;
  const saved = id ? await client.from('brands').update({ name }).eq('id', id).select('id, slug, logo_path').single()
    : await client.from('brands').insert({ name, slug: slugify(name) }).select('id, slug, logo_path').single();
  if (saved.error) return { error: saved.error.code === '23505' ? 'A brand with that name already exists.' : 'Could not save the brand.' };
  const logo = form.get('logo');
  if (isFile(logo)) {
    const up = await putImage(client, 'product-media', `brand-${saved.data.slug}`, logo);
    if ('error' in up) return { error: `Brand saved without a logo: ${up.error} Upload it again on the brand's row.` };
    const { error } = await client.from('brands').update({ logo_path: up.path }).eq('id', saved.data.id);
    if (error) {
      await dropImages(client, 'product-media', [up.path]);
      return { error: "Brand saved without a logo. Upload it again on the brand's row." };
    }
    await dropImages(client, 'product-media', [saved.data.logo_path]);
  }
  return done();
}

/** Archived brands drop out of the picker and the apps; products keep them until edited. */
export async function setBrandArchived(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = z.object({ id: z.guid(), archived: z.enum(['true', 'false']) }).safeParse(fields(form));
  if (!input.success) return { error: 'Invalid request.' };
  const { error } = await client.from('brands').update({ archived_at: input.data.archived === 'true' ? new Date().toISOString() : null }).eq('id', input.data.id);
  return error ? { error: 'Could not change the brand.' } : done();
}

const moderation = z.object({ id: z.guid(), status: z.enum(['approved', 'rejected', 'pending']) });

/** Approve (shows on the product), reject (hidden) or send back to the queue. */
export async function moderateReview(_: ActionState, form: FormData): Promise<ActionState> {
  const { client } = await requireStaff('catalogue_manager');
  const input = moderation.safeParse(fields(form));
  if (!input.success) return { error: 'Invalid request.' };
  const { error } = await client.from('reviews').update({ status: input.data.status }).eq('id', input.data.id);
  if (error) return { error: 'Could not update the review.' };
  revalidatePath('/catalogue/reviews');
  await revalidateStorefront(['catalogue']);
  return { ok: true };
}

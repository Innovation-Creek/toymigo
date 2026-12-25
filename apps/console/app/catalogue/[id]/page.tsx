import { mediaUrl } from '@toymigo/api';
import { docToMarkdown, formatGHS } from '@toymigo/core';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ActionForm } from '@/components/action-form';
import { Field, ScheduleFields, StatusPill } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { env } from '@/lib/env';
import { requireStaff } from '@/lib/staff';
import { addPhoto, addVariant, adjustStock, removePhoto, saveProduct, savePhoto, saveVariant } from '../actions';

export const metadata = { title: 'Edit product' };

const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '');
const cedisInput = (p: number | null) => (p === null ? '' : (p / 100).toFixed(2));

function VariantFields({ v }: { v?: { colour: string | null; price_pesewas: number; compare_at_pesewas: number | null; weight_grams: number | null; length_cm: number | null; width_cm: number | null; height_cm: number | null } }) {
  return (
    <>
      <Field label="Colour"><input name="colour" defaultValue={v?.colour ?? ''} className="field w-28" /></Field>
      <Field label="Price (GH₵)"><input name="price" required defaultValue={v ? cedisInput(v.price_pesewas) : ''} placeholder="2500.00" className="field w-28" /></Field>
      <Field label="Was (GH₵)"><input name="compareAt" defaultValue={cedisInput(v?.compare_at_pesewas ?? null)} placeholder="optional" className="field w-28" /></Field>
      <Field label="Box kg"><input name="weightKg" type="number" step="0.1" required defaultValue={v?.weight_grams ? v.weight_grams / 1000 : ''} className="field w-20" /></Field>
      <Field label="L cm"><input name="lengthCm" type="number" required defaultValue={v?.length_cm ?? ''} className="field w-20" /></Field>
      <Field label="W cm"><input name="widthCm" type="number" defaultValue={v?.width_cm ?? ''} className="field w-20" /></Field>
      <Field label="H cm"><input name="heightCm" type="number" defaultValue={v?.height_cm ?? ''} className="field w-20" /></Field>
    </>
  );
}

export default async function EditProduct({ params }: PageProps<'/catalogue/[id]'>) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const [{ data: p }, { data: categories }, { data: brands }] = await Promise.all([
    client.from('products').select(`*, product_categories(category_id),
      product_variants(id, sku, colour, price_pesewas, compare_at_pesewas, stock_on_hand, stock_reserved, weight_grams, length_cm, width_cm, height_cm, archived_at),
      product_media(id, storage_path, alt, sort_order, variant_id)`).eq('id', id.data).maybeSingle(),
    client.from('categories').select('id, name, is_active').order('sort_order'),
    client.from('brands').select('id, name, archived_at').order('name'),
  ]);
  if (!p) notFound();
  const specs = (p.specs ?? {}) as Record<string, unknown>;
  const inCategory = new Set(p.product_categories.map((c) => c.category_id));
  const variants = [...p.product_variants].sort((a, b) => a.sku.localeCompare(b.sku));
  const media = [...p.product_media].sort((a, b) => a.sort_order - b.sort_order);

  return (
    <Shell roles={roles} email={user.email}>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/catalogue" className="text-sm font-semibold text-brand-blue">← Catalogue</Link>
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <StatusPill status={p.status} />
        <span className="text-sm text-ink-subtle">/products/{p.slug}</span>
      </div>

      <section className="card">
        <h2 className="mb-3 font-bold">Details</h2>
        <ActionForm action={saveProduct} className="grid gap-4 md:grid-cols-4">
          <input type="hidden" name="productId" value={p.id} />
          <Field label="Name" className="md:col-span-2"><input name="name" required defaultValue={p.name} className="field" /></Field>
          <ScheduleFields status={p.status} publishAt={p.publish_at} label={p.name} />
          <fieldset className="flex flex-col gap-1 md:col-span-2">
            <legend className="text-sm font-semibold">Categories</legend>
            <div className="flex flex-wrap gap-3">
              {(categories ?? []).map((c) => (
                <label key={c.id} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" name="categoryId" value={c.id} defaultChecked={inCategory.has(c.id)} />{c.name}{!c.is_active && ' (hidden)'}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label="Brand">
            <select name="brandId" defaultValue={p.brand_id ?? ''} className="field"><option value="">None</option>{(brands ?? []).filter((b) => !b.archived_at || b.id === p.brand_id).map((b) => <option key={b.id} value={b.id}>{b.name}{b.archived_at ? ' (archived)' : ''}</option>)}</select>
          </Field>
          <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold"><input type="checkbox" name="featured" defaultChecked={p.featured} />Featured on Home</label>

          <Field label="Description" className="md:col-span-4" hint="Blank line = new paragraph. ## Heading, - bullet, **bold**, *italic*, [link](/info/delivery).">
            <textarea name="description" rows={5} defaultValue={docToMarkdown(p.description)} className="rounded-xl border border-border p-3 font-normal" />
          </Field>

          <h3 className="font-bold md:col-span-4">Specs (shown on the product page and used by Filters)</h3>
          <Field label="Model"><input name="model" defaultValue={str(specs.model)} placeholder="OYT-988B" className="field" /></Field>
          <Field label="Seats"><input name="seats" type="number" min={1} max={4} defaultValue={str(specs.seats)} className="field" /></Field>
          <Field label="Battery" hint="As printed, e.g. 12V 7Ah"><input name="battery" defaultValue={str(specs.battery)} className="field" /></Field>
          <Field label="Battery voltage (V)" hint="Number used by the battery filter"><input name="batteryVoltage" type="number" step="0.1" defaultValue={p.battery_voltage ?? ''} className="field" /></Field>
          <Field label="Motors"><input name="motors" defaultValue={str(specs.motors)} placeholder="2 × 550" className="field" /></Field>
          <Field label="Drive"><input name="drive" defaultValue={str(specs.drive)} placeholder="Forward & reverse" className="field" /></Field>
          <Field label="Charge time (hours)"><input name="chargeHours" type="number" step="0.5" defaultValue={p.charge_time_hours ?? ''} className="field" /></Field>
          <Field label="Max rider weight (kg)"><input name="riderKg" type="number" step="0.5" defaultValue={p.max_rider_weight_kg ?? ''} className="field" /></Field>
          <Field label="Age from (months)" hint="36 = 3 years"><input name="ageMin" type="number" min={0} defaultValue={p.age_min_months ?? ''} className="field" /></Field>
          <Field label="Age to (months)" hint="96 = 8 years"><input name="ageMax" type="number" min={0} defaultValue={p.age_max_months ?? ''} className="field" /></Field>
          <label className="flex items-center gap-2 self-center text-sm font-semibold"><input type="checkbox" name="assembly" defaultChecked={p.assembly_required} />Needs assembly</label>
          <Field label="Features" className="md:col-span-2" hint="One per line. The first is the card highlight.">
            <textarea name="features" rows={4} defaultValue={Array.isArray(specs.features) ? specs.features.join('\n') : ''} className="rounded-xl border border-border p-3 font-normal" />
          </Field>
          <Field label="Safety notes" className="md:col-span-2"><textarea name="safetyNotes" rows={4} defaultValue={p.safety_notes ?? ''} className="rounded-xl border border-border p-3 font-normal" /></Field>
          <div className="md:col-span-4"><button className="btn">Save details</button></div>
        </ActionForm>
      </section>

      <section className="card flex flex-col gap-4">
        <h2 className="font-bold">Variants, prices and stock</h2>
        {variants.map((v) => (
          <div key={v.id} className={`flex flex-col gap-2 border-t border-border pt-4 first-of-type:border-0 first-of-type:pt-0 ${v.archived_at ? 'opacity-60' : ''}`}>
            <p className="font-semibold">{v.sku} <span className="text-sm font-normal text-ink-subtle">· {formatGHS(v.price_pesewas)} · {v.stock_on_hand - v.stock_reserved} available ({v.stock_reserved} reserved)</span></p>
            <ActionForm action={saveVariant} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="variantId" value={v.id} />
              <VariantFields v={v} />
              <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="archived" defaultChecked={!!v.archived_at} />Hidden</label>
              <button className="btn btn-secondary">Save</button>
            </ActionForm>
            <ActionForm action={adjustStock} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="variantId" value={v.id} />
              <Field label="Stock change"><input name="quantity" type="number" placeholder="+/- qty" required className="field w-24" /></Field>
              <Field label="Reason"><select name="reason" className="field"><option value="restock">Restock</option><option value="correction">Correction</option><option value="return">Return</option></select></Field>
              <Field label="Note"><input name="note" maxLength={200} className="field" /></Field>
              <button className="btn btn-secondary">Apply</button>
            </ActionForm>
          </div>
        ))}
        <details className="rounded-xl bg-cream p-4">
          <summary className="cursor-pointer font-semibold">Add a variant (e.g. another colour)</summary>
          <ActionForm action={addVariant} className="mt-3 flex flex-wrap items-end gap-2">
            <input type="hidden" name="productId" value={p.id} />
            <Field label="SKU"><input name="sku" required className="field w-36" /></Field>
            <VariantFields />
            <button className="btn">Add variant</button>
          </ActionForm>
          <p className="mt-2 text-xs text-ink-subtle">New variants start with 0 stock. Use Restock above to add units.</p>
        </details>
      </section>

      <section className="card flex flex-col gap-4">
        <h2 className="font-bold">Photos</h2>
        <p className="text-sm text-ink-subtle">Position 0 is the main photo on cards. Link a photo to a colour to show it when that colour is picked.</p>
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {media.map((m) => (
            <li key={m.id} className="flex flex-col gap-2 rounded-xl border border-border p-3">
              <img src={mediaUrl(env.url, 'product-media', m.storage_path)} alt={m.alt} className="aspect-[4/3] w-full rounded-lg bg-cream object-contain" />
              <ActionForm action={savePhoto} className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="mediaId" value={m.id} />
                <Field label="Description" className="flex-1"><input name="alt" required defaultValue={m.alt} maxLength={200} className="field" /></Field>
                <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={m.sort_order} className="field w-20" /></Field>
                <Field label="Colour">
                  <select name="variantId" defaultValue={m.variant_id ?? ''} className="field">
                    <option value="">All</option>{variants.map((v) => <option key={v.id} value={v.id}>{v.colour ?? v.sku}</option>)}
                  </select>
                </Field>
                <button className="btn btn-secondary">Save</button>
              </ActionForm>
              <ActionForm action={removePhoto}>
                <input type="hidden" name="mediaId" value={m.id} />
                <button className="text-sm font-semibold text-brand-orange-text underline">Remove photo</button>
              </ActionForm>
            </li>
          ))}
        </ul>
        <ActionForm action={addPhoto} imagesTo="product-media" className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <input type="hidden" name="productId" value={p.id} />
          <Field label="New photo" hint="JPG, PNG or WebP, up to 5 MB"><input name="image" type="file" required accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" /></Field>
          <Field label="Description (alt text)" className="flex-1"><input name="alt" required maxLength={200} placeholder={`${p.name} in blue, side view`} className="field" /></Field>
          <button className="btn">Upload</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

import { formatGHS } from '@toymigo/core';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { CATALOGUE_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { adjustStock, createProduct, setProductStatus, updatePrice } from './actions';

export const metadata = { title: 'Catalogue' };

export default async function Catalogue() {
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const [{ data: products }, { data: categories }] = await Promise.all([
    client.from('products').select('id, name, slug, status, product_variants(id, sku, colour, price_pesewas, stock_on_hand, stock_reserved)').is('archived_at', null).order('name'),
    client.from('categories').select('id, name').order('sort_order'),
  ]);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Catalogue</h1>
      <SubNav items={CATALOGUE_NAV} current="/catalogue" />
      <div className="card overflow-x-auto">
        <table>
          <thead><tr><th>Product</th><th>Status</th><th>Variant</th><th>Price</th><th>Stock (on hand / reserved)</th></tr></thead>
          <tbody>
            {(products ?? []).flatMap((p) => p.product_variants.map((v, i) => (
              <tr key={v.id}>
                {i === 0 && <td rowSpan={p.product_variants.length} className="font-semibold"><Link href={`/catalogue/${p.id}`} className="text-brand-blue underline">{p.name}</Link></td>}
                {i === 0 && (
                  <td rowSpan={p.product_variants.length}>
                    <ActionForm action={setProductStatus} className="flex gap-1">
                      <input type="hidden" name="productId" value={p.id} />
                      <select name="status" defaultValue={p.status} aria-label={`Status of ${p.name}`} className="field">
                        <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                      </select>
                      <button className="btn btn-secondary">Save</button>
                    </ActionForm>
                  </td>
                )}
                <td>{v.sku}{v.colour ? ` · ${v.colour}` : ''}</td>
                <td>
                  <ActionForm action={updatePrice} className="flex gap-1">
                    <input type="hidden" name="variantId" value={v.id} />
                    <input name="price" defaultValue={(v.price_pesewas / 100).toFixed(2)} aria-label={`Price of ${v.sku} in cedis`} className="field w-28" />
                    <button className="btn btn-secondary" title={formatGHS(v.price_pesewas)}>Save</button>
                  </ActionForm>
                </td>
                <td>
                  <ActionForm action={adjustStock} className="flex flex-wrap items-center gap-1">
                    <span className="w-16">{v.stock_on_hand} / {v.stock_reserved}</span>
                    <input type="hidden" name="variantId" value={v.id} />
                    <input name="quantity" type="number" placeholder="+/- qty" aria-label={`Stock change for ${v.sku}`} className="field w-24" required />
                    <select name="reason" aria-label="Reason" className="field"><option value="restock">Restock</option><option value="correction">Correction</option><option value="return">Return</option></select>
                    <button className="btn btn-secondary">Apply</button>
                  </ActionForm>
                </td>
              </tr>
            )))}
          </tbody>
        </table>
      </div>
      <section className="card">
        <h2 className="mb-3 font-bold">New product (saved as draft, then opens the full editor)</h2>
        <ActionForm action={createProduct} imagesTo="product-media" className="grid gap-3 sm:grid-cols-3">
          <label className="flex flex-col gap-1 text-sm font-semibold">Name<input name="name" required className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Model<input name="model" placeholder="OYT-000" className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Category<select name="categoryId" required className="field">{(categories ?? []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">SKU<input name="sku" required className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Colour<input name="colour" className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Price (GH₵)<input name="price" required placeholder="2500.00" className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Boxed weight (kg)<input name="weightKg" type="number" step="0.1" required className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Longest box side (cm)<input name="longestCm" type="number" required className="field" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold">Photo<input name="image" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm" /></label>
          <label className="flex flex-col gap-1 text-sm font-semibold sm:col-span-2">Photo description (alt text)<input name="alt" className="field" /></label>
          <button className="btn self-end">Create draft</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

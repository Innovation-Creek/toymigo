import { ActionForm } from '@/components/action-form';
import { CATALOGUE_NAV, Field, ScheduleFields, StatusPill, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { addToCollection, saveCollection, saveCollectionItem } from '../actions';

export const metadata = { title: 'Collections' };

export default async function Collections() {
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const [{ data: collections }, { data: products }] = await Promise.all([
    client.from('collections').select('id, slug, name, kind, status, publish_at, collection_items(id, sort_order, products(id, name, status))').is('archived_at', null).order('name'),
    client.from('products').select('id, name').is('archived_at', null).neq('status', 'archived').order('name'),
  ]);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Catalogue</h1>
      <SubNav items={CATALOGUE_NAV} current="/catalogue/collections" />
      <p className="text-sm text-ink-subtle">Collections are hand-picked product lists. Home product rails and page product grids show a collection, in position order. Only published products appear to customers.</p>
      {(collections ?? []).map((c) => {
        const items = [...c.collection_items].sort((a, b) => a.sort_order - b.sort_order);
        const inIt = new Set(items.map((i) => i.products?.id));
        return (
          <section key={c.id} className="card flex flex-col gap-3">
            <ActionForm action={saveCollection} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="id" value={c.id} />
              <Field label="Name" className="flex-1"><input name="name" required defaultValue={c.name} maxLength={80} className="field font-bold" /></Field>
              <ScheduleFields status={c.status} publishAt={c.publish_at} label={c.name} />
              <button className="btn btn-secondary">Save</button>
            </ActionForm>
            <p className="text-xs text-ink-subtle">Slug for rails and grids: <code>{c.slug}</code>{c.kind === 'rule' && ' · rule-based collections are not editable here yet'}</p>
            <ul className="flex flex-col gap-2">
              {items.map((i) => (
                <li key={i.id}>
                  <ActionForm action={saveCollectionItem} className="flex flex-wrap items-center gap-2">
                    <input type="hidden" name="itemId" value={i.id} />
                    <input name="sortOrder" type="number" min={0} defaultValue={i.sort_order} aria-label={`Position of ${i.products?.name}`} className="field w-20" />
                    <span className="flex-1">{i.products?.name} {i.products && i.products.status !== 'published' && <StatusPill status={i.products.status} />}</span>
                    <button className="btn btn-secondary">Move</button>
                    <button name="remove" value="1" className="text-sm font-semibold text-brand-orange-text underline">Remove</button>
                  </ActionForm>
                </li>
              ))}
              {!items.length && <li className="text-sm text-ink-subtle">No products yet.</li>}
            </ul>
            <ActionForm action={addToCollection} className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="collectionId" value={c.id} />
              <Field label="Add a product">
                <select name="productId" required className="field">
                  {(products ?? []).filter((p) => !inIt.has(p.id)).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </Field>
              <button className="btn btn-secondary">Add</button>
            </ActionForm>
          </section>
        );
      })}
      <section className="card">
        <ActionForm action={saveCollection} className="flex flex-wrap items-end gap-2">
          <Field label="New collection" className="flex-1"><input name="name" required maxLength={80} placeholder="e.g. Christmas gifts" className="field" /></Field>
          <input type="hidden" name="status" value="draft" />
          <button className="btn">Create (as draft)</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

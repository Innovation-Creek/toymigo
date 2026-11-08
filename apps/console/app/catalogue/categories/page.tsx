import { ActionForm } from '@/components/action-form';
import { CATALOGUE_NAV, Field, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveCategory } from '../actions';

export const metadata = { title: 'Categories' };

export default async function Categories() {
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const { data: categories } = await client.from('categories').select('id, slug, name, sort_order, is_active, product_categories(count)').is('archived_at', null).order('sort_order');
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Catalogue</h1>
      <SubNav items={CATALOGUE_NAV} current="/catalogue/categories" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Categories</h2>
        <p className="text-sm text-ink-subtle">Shown as the &ldquo;type of ride&rdquo; tiles on Home and in Filters, in position order. Hidden categories disappear from the apps but keep their products.</p>
        {(categories ?? []).map((c) => (
          <ActionForm key={c.id} action={saveCategory} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
            <input type="hidden" name="id" value={c.id} />
            <Field label="Name" className="flex-1"><input name="name" required defaultValue={c.name} maxLength={80} className="field" /></Field>
            <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={c.sort_order} className="field w-20" /></Field>
            <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={c.is_active} />Visible</label>
            <span className="pb-2 text-xs text-ink-subtle">/{c.slug} · {c.product_categories[0]?.count ?? 0} product{c.product_categories[0]?.count === 1 ? '' : 's'}</span>
            <button className="btn btn-secondary">Save</button>
          </ActionForm>
        ))}
        <ActionForm action={saveCategory} className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <Field label="New category" className="flex-1"><input name="name" required maxLength={80} placeholder="e.g. Ride-on Tractors" className="field" /></Field>
          <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={(categories?.length ?? 0) + 1} className="field w-20" /></Field>
          <button className="btn">Add</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

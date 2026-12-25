import { mediaUrl } from '@toymigo/api';
import { ActionForm } from '@/components/action-form';
import { CATALOGUE_NAV, Field, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { env } from '@/lib/env';
import { requireStaff } from '@/lib/staff';
import { saveBrand, setBrandArchived } from '../actions';

export const metadata = { title: 'Brands' };

const LOGO_HINT = 'JPG, PNG or WebP, up to 5 MB';

export default async function Brands() {
  const { client, user, roles } = await requireStaff('catalogue_manager');
  const { data: brands } = await client.from('brands').select('id, slug, name, logo_path, archived_at, products(count)').order('archived_at', { nullsFirst: true }).order('name');
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Catalogue</h1>
      <SubNav items={CATALOGUE_NAV} current="/catalogue/brands" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Brands</h2>
        <p className="text-sm text-ink-subtle">Pick a brand on each product. Archived brands leave the brand picker and the apps; their products keep the brand until you change it.</p>
        {(brands ?? []).map((b) => {
          const count = b.products[0]?.count ?? 0;
          return (
            <div key={b.id} className={`flex flex-wrap items-end gap-3 border-t border-border pt-3 ${b.archived_at ? 'opacity-70' : ''}`}>
              {b.logo_path
                ? <img src={mediaUrl(env.url, 'product-media', b.logo_path)} alt={`${b.name} logo`} className="h-12 w-20 rounded-lg bg-cream object-contain" />
                : <span className="flex h-12 w-20 items-center justify-center rounded-lg bg-cream text-xs text-ink-subtle">No logo</span>}
              <ActionForm action={saveBrand} imagesTo="product-media" className="flex flex-1 flex-wrap items-end gap-2">
                <input type="hidden" name="id" value={b.id} />
                <Field label="Name" className="flex-1"><input name="name" required defaultValue={b.name} maxLength={80} className="field" /></Field>
                <Field label={b.logo_path ? 'Replace logo' : 'Logo'} hint={LOGO_HINT}><input name="logo" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" /></Field>
                <span className="pb-2 text-xs text-ink-subtle">{b.archived_at ? 'Archived · ' : ''}{count} product{count === 1 ? '' : 's'}</span>
                <button className="btn btn-secondary">Save</button>
              </ActionForm>
              <ActionForm action={setBrandArchived}>
                <input type="hidden" name="id" value={b.id} />
                <input type="hidden" name="archived" value={b.archived_at ? 'false' : 'true'} />
                <button className="pb-2 text-sm font-semibold text-brand-orange-text underline">{b.archived_at ? 'Restore' : 'Archive'}<span className="sr-only"> {b.name}</span></button>
              </ActionForm>
            </div>
          );
        })}
        <ActionForm action={saveBrand} imagesTo="product-media" className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <Field label="New brand" className="flex-1"><input name="name" required maxLength={80} placeholder="e.g. Demo Rides" className="field" /></Field>
          <Field label="Logo (optional)" hint={LOGO_HINT}><input name="logo" type="file" accept="image/jpeg,image/png,image/webp" className="text-sm font-normal" /></Field>
          <button className="btn">Add</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

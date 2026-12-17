import { ActionForm } from '@/components/action-form';
import { CONTENT_NAV, Field, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { toLocalInput } from '@/lib/form';
import { requireStaff } from '@/lib/staff';
import { addSection, saveAnnouncement, saveSection } from './actions';

export const metadata = { title: 'Content' };

const KIND_LABEL: Record<string, string> = { hero_carousel: 'Hero banners', category_tiles: 'Category tiles', product_rail: 'Product rail' };

const StatusSelect = ({ value, label }: { value: string; label: string }) => (
  <Field label="Status">
    <select name="status" defaultValue={value === 'scheduled' ? 'draft' : value} aria-label={`Status of ${label}`} className="field">
      <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
    </select>
  </Field>
);

export default async function Content() {
  const { client, user, roles } = await requireStaff('content_editor');
  const [{ data: announcements }, { data: sections }, { data: collections }] = await Promise.all([
    client.from('announcements').select('id, message, link_url, starts_at, ends_at, status').order('created_at', { ascending: false }),
    client.from('home_sections').select('id, kind, title, config, sort_order, status').neq('status', 'archived').order('sort_order'),
    client.from('collections').select('slug, name, status').is('archived_at', null).order('name'),
  ]);
  const blank = { id: '', message: '', link_url: null, starts_at: null, ends_at: null, status: 'draft' };
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Content</h1>
      <SubNav items={CONTENT_NAV} current="/content" />

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Home screen</h2>
        <p className="text-sm text-ink-subtle">Sections show on the web home page and the app&rsquo;s Home tab in position order. The app shows the first published product rail.</p>
        {(sections ?? []).map((s) => {
          const config = (s.config ?? {}) as { collectionSlug?: string; limit?: number };
          return (
            <ActionForm key={s.id} action={saveSection} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
              <input type="hidden" name="id" value={s.id} />
              <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={s.sort_order} className="field w-20" /></Field>
              <span className="pb-2 text-sm font-semibold">{KIND_LABEL[s.kind] ?? s.kind}</span>
              <Field label="Title" className="flex-1"><input name="title" defaultValue={s.title ?? ''} maxLength={120} className="field" /></Field>
              {s.kind === 'product_rail' && (<>
                <Field label="Collection">
                  <select name="collectionSlug" defaultValue={config.collectionSlug ?? ''} className="field">
                    <option value="" disabled>Pick one</option>
                    {(collections ?? []).map((c) => <option key={c.slug} value={c.slug}>{c.name}{c.status !== 'published' ? ` (${c.status})` : ''}</option>)}
                  </select>
                </Field>
                <Field label="Show up to"><input name="limit" type="number" min={1} max={24} defaultValue={config.limit ?? 8} className="field w-20" /></Field>
              </>)}
              <StatusSelect value={s.status} label={s.title ?? s.kind} />
              <button className="btn btn-secondary">Save</button>
            </ActionForm>
          );
        })}
        <ActionForm action={addSection} className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <Field label="Add a section">
            <select name="kind" className="field"><option value="product_rail">Product rail (from a collection)</option><option value="category_tiles">Category tiles</option><option value="hero_carousel">Hero banners (from Banners)</option></select>
          </Field>
          <button className="btn">Add as draft</button>
        </ActionForm>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Announcement bar</h2>
        <p className="text-sm text-ink-subtle">The newest published announcement inside its dates shows at the top of the website. Times are Accra time.</p>
        {[...(announcements ?? []), blank].map((a) => (
          <ActionForm key={a.id || 'new'} action={saveAnnouncement} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
            {a.id && <input type="hidden" name="id" value={a.id} />}
            <Field label={a.id ? 'Message' : 'New announcement'} className="min-w-64 flex-1"><input name="message" defaultValue={a.message} maxLength={200} required className="field" /></Field>
            <Field label="Link"><input name="linkUrl" defaultValue={a.link_url ?? ''} placeholder="/info/delivery" className="field w-40" /></Field>
            <Field label="From"><input name="startsAt" type="datetime-local" defaultValue={toLocalInput(a.starts_at)} className="field" /></Field>
            <Field label="Until"><input name="endsAt" type="datetime-local" defaultValue={toLocalInput(a.ends_at)} className="field" /></Field>
            <StatusSelect value={a.status} label={a.message || 'new announcement'} />
            <button className="btn">{a.id ? 'Save' : 'Add'}</button>
          </ActionForm>
        ))}
      </section>
    </Shell>
  );
}

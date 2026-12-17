import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { CONTENT_NAV, Field, StatusPill, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { createPage } from '../actions';

export const metadata = { title: 'Pages' };

export default async function Pages() {
  const { client, user, roles } = await requireStaff('content_editor');
  const { data: pages } = await client.from('pages').select('id, slug, title, status, publish_at, updated_at').is('archived_at', null).order('slug');
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Content</h1>
      <SubNav items={CONTENT_NAV} current="/content/pages" />
      <section className="card">
        <p className="mb-3 text-sm text-ink-subtle">Pages show on the website at /info/&hellip; and in the app (Terms, Privacy and Help are linked from Settings).</p>
        <table>
          <thead><tr><th>Page</th><th>Address</th><th>Status</th><th>Last changed</th></tr></thead>
          <tbody>
            {(pages ?? []).map((p) => (
              <tr key={p.id}>
                <td><Link href={`/content/pages/${p.id}`} className="font-semibold text-brand-blue underline">{p.title}</Link></td>
                <td className="text-sm text-ink-subtle">/info/{p.slug}</td>
                <td><StatusPill status={p.status} />{p.status === 'scheduled' && p.publish_at && <span className="ml-2 text-xs">{p.publish_at.slice(0, 16).replace('T', ' ')}</span>}</td>
                <td className="text-sm">{new Date(p.updated_at).toLocaleString('en-GB', { timeZone: 'Africa/Accra', dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <ActionForm action={createPage} className="flex flex-wrap items-end gap-2">
          <Field label="New page title" className="flex-1"><input name="title" required maxLength={120} placeholder="e.g. Safety guide" className="field" /></Field>
          <Field label="Address (optional)" hint="Made from the title if blank"><input name="slug" placeholder="safety-guide" className="field" /></Field>
          <button className="btn">Create draft</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

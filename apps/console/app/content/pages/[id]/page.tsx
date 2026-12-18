import Link from 'next/link';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ActionForm } from '@/components/action-form';
import { StatusPill } from '@/components/form-bits';
import { PageEditor } from '@/components/page-editor';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { restoreRevision } from '../../actions';

export const metadata = { title: 'Edit page' };

const when = (iso: string) => new Date(iso).toLocaleString('en-GB', { timeZone: 'Africa/Accra', dateStyle: 'medium', timeStyle: 'short' });

export default async function EditPage({ params }: PageProps<'/content/pages/[id]'>) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { client, user, roles } = await requireStaff('content_editor');
  const [{ data: page }, { data: collections }, { data: faqs }, { data: revisions }] = await Promise.all([
    client.from('pages').select('id, slug, title, seo_description, status, publish_at, blocks').eq('id', id.data).maybeSingle(),
    client.from('collections').select('slug, name').is('archived_at', null).order('name'),
    client.from('faqs').select('group_name'),
    client.from('content_revisions').select('id, created_at, snapshot').eq('entity_type', 'pages').eq('entity_id', id.data).order('created_at', { ascending: false }).limit(15),
  ]);
  if (!page) notFound();
  // The link signs a fresh 15-minute token on each click, so it never goes stale while the editor is open.
  const preview = process.env.WEB_URL && process.env.PREVIEW_SECRET ? `/content/pages/${page.id}/preview` : null;
  const groups = [...new Set((faqs ?? []).map((f) => f.group_name))].sort();

  return (
    <Shell roles={roles} email={user.email}>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/content/pages" className="text-sm font-semibold text-brand-blue">← Pages</Link>
        <h1 className="text-2xl font-bold">{page.title}</h1>
        <StatusPill status={page.status} />
        <span className="text-sm text-ink-subtle">/info/{page.slug}</span>
        {preview && (
          <a href={preview} target="_blank" rel="noopener noreferrer" className="btn btn-secondary ml-auto">
            Preview saved version<span className="sr-only"> (opens the website in a new tab)</span>
          </a>
        )}
        {preview && (
          <a href={`/content/pages/${page.id}/preview?app=1`} className="btn btn-secondary">
            Preview in the app<span className="sr-only"> (on a phone with ToyMigo installed)</span>
          </a>
        )}
      </div>
      <div className="grid gap-6 xl:grid-cols-[1fr_280px]">
        {/* Keyed to the latest revision so a restore or save reloads the editor's state. */}
        <PageEditor key={revisions?.[0]?.id ?? 'none'} page={page} collections={collections ?? []} faqGroups={groups} />
        <aside className="card flex h-fit flex-col gap-2">
          <h2 className="font-bold">History</h2>
          <p className="text-xs text-ink-subtle">Every save is kept. Restoring brings back that version&rsquo;s title and content; the status stays as it is.</p>
          <ul className="flex flex-col gap-2">
            {(revisions ?? []).map((r, i) => {
              const s = r.snapshot as { title?: string; status?: string };
              return (
                <li key={r.id} className="flex items-center gap-2 border-t border-border pt-2 text-sm">
                  <span className="flex-1">{when(r.created_at)}<br /><span className="text-xs text-ink-subtle">{s.title} · {s.status}</span></span>
                  {i === 0 ? <span className="text-xs text-ink-subtle">Current</span> : (
                    <ActionForm action={restoreRevision}>
                      <input type="hidden" name="revisionId" value={r.id} />
                      <button className="text-sm font-semibold text-brand-blue underline">Restore</button>
                    </ActionForm>
                  )}
                </li>
              );
            })}
            {!revisions?.length && <li className="text-sm text-ink-subtle">No saved versions yet.</li>}
          </ul>
        </aside>
      </div>
    </Shell>
  );
}

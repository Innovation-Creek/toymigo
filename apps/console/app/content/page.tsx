import { ActionForm } from '@/components/action-form';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveAnnouncement, savePage, setSectionStatus } from './actions';

export const metadata = { title: 'Content' };

type Doc = { content?: { content?: { text?: string }[] }[] };
const plainText = (blocks: unknown) => (Array.isArray(blocks) ? blocks : [])
  .filter((b) => b.type === 'rich_text').flatMap((b) => ((b.props?.doc as Doc)?.content ?? []).map((p) => (p.content ?? []).map((t) => t.text ?? '').join('')))
  .join('\n\n');

const StatusSelect = ({ value }: { value: string }) => (
  <select name="status" defaultValue={value === 'scheduled' ? 'draft' : value} aria-label="Status" className="field">
    <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
  </select>
);

export default async function Content() {
  const { client, user, roles } = await requireStaff('content_editor');
  const [{ data: announcements }, { data: pages }, { data: sections }] = await Promise.all([
    client.from('announcements').select('id, message, status').order('created_at', { ascending: false }),
    client.from('pages').select('id, slug, title, blocks, status').order('slug'),
    client.from('home_sections').select('id, kind, title, status').order('sort_order'),
  ]);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Content</h1>
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Announcement bar</h2>
        {[...(announcements ?? []), { id: '', message: '', status: 'draft' }].map((a) => (
          <ActionForm key={a.id || 'new'} action={saveAnnouncement} className="flex flex-wrap gap-2">
            {a.id && <input type="hidden" name="id" value={a.id} />}
            <input name="message" defaultValue={a.message} placeholder="New announcement" aria-label="Announcement text" className="field flex-1" />
            <StatusSelect value={a.status} />
            <button className="btn">{a.id ? 'Save' : 'Add'}</button>
          </ActionForm>
        ))}
      </section>
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Home sections</h2>
        {(sections ?? []).map((s) => (
          <ActionForm key={s.id} action={setSectionStatus} className="flex items-center gap-2">
            <input type="hidden" name="id" value={s.id} />
            <span className="flex-1">{s.title ?? s.kind} <span className="text-xs text-ink-subtle">({s.kind})</span></span>
            <StatusSelect value={s.status} />
            <button className="btn btn-secondary">Save</button>
          </ActionForm>
        ))}
      </section>
      {(pages ?? []).map((p) => (
        <section key={p.id} className="card">
          <ActionForm action={savePage} className="flex flex-col gap-2">
            <input type="hidden" name="id" value={p.id} />
            <div className="flex flex-wrap items-center gap-2">
              <input name="title" defaultValue={p.title} aria-label="Page title" className="field flex-1 font-bold" />
              <span className="text-sm text-ink-subtle">/info/{p.slug}</span>
              <StatusSelect value={p.status} />
              <button className="btn">Save &amp; publish</button>
            </div>
            <textarea name="body" defaultValue={plainText(p.blocks)} rows={4} aria-label={`Text of ${p.title}`} className="rounded-xl border border-border p-3" />
          </ActionForm>
        </section>
      ))}
    </Shell>
  );
}

import { ActionForm } from '@/components/action-form';
import { CONTENT_NAV, Field, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveFaq } from '../actions';

export const metadata = { title: 'FAQs' };

type Faq = { id: string; group_name: string; question: string; answer: string; sort_order: number; is_active: boolean };

function FaqForm({ f, groups }: { f?: Faq; groups: string[] }) {
  return (
    <ActionForm action={saveFaq} className="grid gap-2 border-t border-border pt-3 md:grid-cols-[160px_1fr_80px_auto]">
      {f && <input type="hidden" name="id" value={f.id} />}
      <Field label="Group"><input name="group" list="faq-groups" required defaultValue={f?.group_name ?? groups[0] ?? ''} maxLength={80} className="field" /></Field>
      <Field label={f ? 'Question' : 'New question'}><input name="question" required defaultValue={f?.question ?? ''} maxLength={300} className="field" /></Field>
      <Field label="Position"><input name="sortOrder" type="number" min={0} defaultValue={f?.sort_order ?? 0} className="field" /></Field>
      <div className="flex items-end gap-2 pb-0.5">
        {f && <label className="flex items-center gap-2 pb-2 text-sm"><input type="checkbox" name="active" defaultChecked={f.is_active} />Shown</label>}
        <button className="btn btn-secondary">{f ? 'Save' : 'Add'}</button>
      </div>
      <Field label="Answer" className="md:col-span-4"><textarea name="answer" required rows={2} defaultValue={f?.answer ?? ''} maxLength={4000} className="rounded-xl border border-border p-3 font-normal" /></Field>
    </ActionForm>
  );
}

export default async function Faqs() {
  const { client, user, roles } = await requireStaff('content_editor');
  const { data: faqs } = await client.from('faqs').select('id, group_name, question, answer, sort_order, is_active').order('group_name').order('sort_order');
  const groups = [...new Set((faqs ?? []).map((f) => f.group_name))];
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Content</h1>
      <SubNav items={CONTENT_NAV} current="/content/faqs" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">FAQs</h2>
        <p className="text-sm text-ink-subtle">Add an FAQ list block to a page to show a group there.</p>
        {(faqs ?? []).map((f) => <FaqForm key={f.id} f={f} groups={groups} />)}
        <FaqForm groups={groups} />
        <datalist id="faq-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
      </section>
    </Shell>
  );
}

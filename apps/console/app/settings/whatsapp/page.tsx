import { WHATSAPP_LANGUAGES, WHATSAPP_UPDATES, whatsappConfigSchema, whatsappProblem } from '@toymigo/core';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { Field, SETTINGS_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveWhatsapp, sendWhatsappTest } from '../actions';

export const metadata = { title: 'WhatsApp' };

export default async function Whatsapp() {
  const { client, user, roles } = await requireStaff('admin');
  const [{ data: settings, error }, { data: summary }] = await Promise.all([
    client.from('site_settings').select('key, value').in('key', ['whatsapp_updates', 'whatsapp_updates_enabled']),
    client.rpc('whatsapp_delivery_summary').maybeSingle(),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));
  const config = whatsappConfigSchema.safeParse(s.whatsapp_updates).data;
  const enabled = s.whatsapp_updates_enabled === true;

  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Settings</h1>
      <SubNav items={SETTINGS_NAV} current="/settings/whatsapp" />
      {error ? <p role="alert">Could not load the WhatsApp settings.</p> : (<>
        <section className="card flex flex-col gap-3">
          <h2 className="font-bold">WhatsApp order updates</h2>
          <p className="text-sm text-ink-subtle">
            Customers who tick the WhatsApp box at checkout get a message when their order moves. Currently {enabled ? 'switched on' : 'switched off'}.
            Meta charges for these messages. <Link href="/help/settings#set-up-whatsapp-order-updates" className="font-semibold text-brand-blue">How to set this up</Link>
          </p>
          <ActionForm action={saveWhatsapp} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start gap-3">
              <Field label="Order updates">
                <select name="enabled" defaultValue={String(enabled)} className="field"><option value="false">Off</option><option value="true">On</option></select>
              </Field>
              <Field label="Phone number ID" hint="From Meta. It isn't the phone number itself.">
                <input name="phoneNumberId" required inputMode="numeric" defaultValue={config?.phoneNumberId} className="field" />
              </Field>
              <Field label="Template language" hint="The language you chose in Meta.">
                <select name="language" defaultValue={config?.language ?? 'en'} className="field">
                  {Object.entries(WHATSAPP_LANGUAGES).map(([code, label]) => <option key={code} value={code}>{label}</option>)}
                </select>
              </Field>
            </div>
            {WHATSAPP_UPDATES.map((u) => (
              <Field key={u.kind} label={`${u.label}: template name`} hint={`Suggested text for Meta: ${u.text}`}>
                {/* Before the first save, suggest the names; afterwards blank means "don't send". */}
                <input name={u.kind} maxLength={512} defaultValue={config ? config.templates[u.kind] : u.kind} className="field max-w-md" />
              </Field>
            ))}
            <p className="text-sm text-ink-subtle">Leave a template name blank to stop that update.</p>
            <button className="btn self-start">Save</button>
          </ActionForm>
        </section>

        <section className="card flex flex-col gap-3">
          <h2 className="font-bold">Send a test</h2>
          <p className="text-sm text-ink-subtle">Sends one real message with the saved settings, even while updates are off.</p>
          <ActionForm action={sendWhatsappTest} done="WhatsApp accepted the message. Check the phone." className="flex flex-wrap items-end gap-2">
            <Field label="Your WhatsApp number"><input name="phone" type="tel" required placeholder="024 123 4567" className="field" /></Field>
            <button className="btn btn-secondary">Send test</button>
          </ActionForm>
        </section>

        <section className="card flex flex-col gap-1">
          <h2 className="font-bold">Last 7 days</h2>
          {summary ? <p className="text-sm">{summary.sent} sent, {summary.waiting} waiting, {summary.not_sent} not sent.</p> : <p role="alert" className="text-sm">Could not load the numbers.</p>}
          {summary?.last_error && <p className="text-sm text-brand-orange-text">Latest problem: {whatsappProblem(summary.last_error)}</p>}
        </section>
      </>)}
    </Shell>
  );
}

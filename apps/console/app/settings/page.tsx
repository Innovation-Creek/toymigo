import { CARRIER_LABELS, GHANA_REGIONS, formatGHS, type CarrierCode } from '@toymigo/core';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { Field, SETTINGS_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { saveContacts, saveRate, saveRefundThreshold, saveThankYou } from './actions';

export const metadata = { title: 'Settings' };

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const kg = (g: number) => `${(g / 1000).toLocaleString('en-GB', { maximumFractionDigits: 1 })} kg`;
const cedisInput = (pesewas: number) => (pesewas / 100).toFixed(2);

export default async function Settings({ searchParams }: PageProps<'/settings'>) {
  const { client, user, roles } = await requireStaff('admin');
  const asked = (await searchParams).region;
  const region = GHANA_REGIONS.find((r) => r === asked) ?? GHANA_REGIONS[0];
  const [{ data: settings }, { data: rates }] = await Promise.all([
    client.from('site_settings').select('key, value'),
    client.from('carrier_rates').select('id, carrier_code, min_weight_g, max_weight_g, max_longest_side_cm, fee_pesewas, est_days_min, est_days_max')
      .eq('region', region).order('carrier_code').order('min_weight_g'),
  ]);
  const s = Object.fromEntries((settings ?? []).map((r) => [r.key, r.value]));
  const threshold = typeof s.refund_approval_threshold_pesewas === 'number' ? s.refund_approval_threshold_pesewas : 0;
  const thankYouPercent = typeof s.thank_you_percent === 'number' ? s.thank_you_percent : 0;
  const thankYouMonths = typeof s.thank_you_valid_months === 'number' ? s.thank_you_valid_months : 6;

  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Settings</h1>
      <SubNav items={SETTINGS_NAV} current="/settings" />

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Contacts</h2>
        <p className="text-sm text-ink-subtle">Shown in the website footer and on help screens.</p>
        <ActionForm action={saveContacts} className="flex flex-wrap items-end gap-2">
          <Field label="Company name" className="min-w-64 flex-1"><input name="companyName" required maxLength={120} defaultValue={str(s.company_name)} className="field" /></Field>
          <Field label="Support phone"><input name="supportPhone" required type="tel" defaultValue={str(s.support_phone)} placeholder="024 123 4567" className="field" /></Field>
          <Field label="Support email (optional)"><input name="supportEmail" type="email" maxLength={200} defaultValue={str(s.support_email)} className="field" /></Field>
          <button className="btn">Save</button>
        </ActionForm>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Refund approval</h2>
        <p className="text-sm text-ink-subtle">Refunds above this amount need an admin to approve them. Currently {formatGHS(threshold)}.</p>
        <ActionForm action={saveRefundThreshold} className="flex flex-wrap items-end gap-2">
          <Field label="Threshold (GH₵)"><input name="threshold" required inputMode="decimal" defaultValue={cedisInput(threshold)} className="field w-32" /></Field>
          <button className="btn">Save</button>
        </ActionForm>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Thank-you code</h2>
        <p className="text-sm text-ink-subtle">When an order is delivered, the customer gets a personal code for their next order, usable once. {thankYouPercent > 0 ? `Currently ${thankYouPercent}% off, valid for ${thankYouMonths} months.` : 'Currently switched off.'} Set 0% to switch it off; codes already sent keep their terms.</p>
        <ActionForm action={saveThankYou} className="flex flex-wrap items-end gap-2">
          <Field label="Percent off"><input name="percent" type="number" required min={0} max={50} defaultValue={thankYouPercent} className="field w-24" /></Field>
          <Field label="Valid for (months)"><input name="months" type="number" required min={1} max={24} defaultValue={thankYouMonths} className="field w-24" /></Field>
          <button className="btn">Save</button>
        </ActionForm>
      </section>

      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Speedaf and EMS delivery rates</h2>
        <p className="text-sm text-ink-subtle">Customers outside the Accra zone see these fees at checkout, by region and parcel weight. Yango prices come live from Yango.</p>
        <nav aria-label="Regions" className="flex flex-wrap gap-1">
          {GHANA_REGIONS.map((r) => (
            <Link key={r} href={`/settings?region=${encodeURIComponent(r)}`} aria-current={r === region ? 'page' : undefined}
              className={`rounded-full px-3 py-1 text-sm ${r === region ? 'bg-accent font-semibold' : 'bg-cream'}`}>{r}</Link>
          ))}
        </nav>
        {(rates ?? []).length === 0 && <p className="text-sm">No rates for {region} yet.</p>}
        {(rates ?? []).map((r) => (
          <ActionForm key={r.id} action={saveRate} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
            <input type="hidden" name="id" value={r.id} />
            <span className="w-48 pb-2 text-sm">
              <span className="font-semibold">{CARRIER_LABELS[r.carrier_code as CarrierCode] ?? r.carrier_code}</span><br />
              {kg(r.min_weight_g)} to {kg(r.max_weight_g)}{r.max_longest_side_cm ? `, up to ${r.max_longest_side_cm} cm` : ''}
            </span>
            <Field label="Fee (GH₵)"><input name="fee" required inputMode="decimal" defaultValue={cedisInput(r.fee_pesewas)} className="field w-28" /></Field>
            <Field label="Days, from"><input name="daysMin" type="number" min={0} max={30} required defaultValue={r.est_days_min} className="field w-20" /></Field>
            <Field label="to"><input name="daysMax" type="number" min={0} max={30} required defaultValue={r.est_days_max} className="field w-20" /></Field>
            <button className="btn btn-secondary">Save</button>
          </ActionForm>
        ))}
      </section>
    </Shell>
  );
}

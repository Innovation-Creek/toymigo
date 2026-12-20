import { formatGHS } from '@toymigo/core';
import { ActionForm } from '@/components/action-form';
import { Field, SETTINGS_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { toLocalInput } from '@/lib/form';
import { requireStaff } from '@/lib/staff';
import { savePromotion } from '../actions';

export const metadata = { title: 'Promo codes' };

type Promo = {
  id: string; code: string; kind: 'percent' | 'fixed'; value: number; min_subtotal_pesewas: number;
  max_uses: number | null; uses_count: number; starts_at: string | null; ends_at: string | null; is_active: boolean;
};

function state(p: Promo, now: number) {
  if (!p.is_active) return 'Off';
  if (p.starts_at && Date.parse(p.starts_at) > now) return 'Starts later';
  if (p.ends_at && Date.parse(p.ends_at) <= now) return 'Ended';
  if (p.max_uses !== null && p.uses_count >= p.max_uses) return 'Used up';
  return 'Live';
}

function PromoFields({ p }: { p?: Promo }) {
  return (
    <>
      <Field label="Type">
        <select name="kind" defaultValue={p?.kind ?? 'percent'} className="field">
          <option value="percent">Percent off</option><option value="fixed">Amount off (GH₵)</option>
        </select>
      </Field>
      <Field label="Value" hint="10 = 10%, or 50.00 = GH₵ 50">
        <input name="value" required inputMode="decimal" className="field w-28" defaultValue={p ? (p.kind === 'percent' ? String(p.value) : (p.value / 100).toFixed(2)) : ''} />
      </Field>
      <Field label="Minimum order (GH₵)"><input name="minSubtotal" inputMode="decimal" className="field w-28" defaultValue={p?.min_subtotal_pesewas ? (p.min_subtotal_pesewas / 100).toFixed(2) : ''} /></Field>
      <Field label="Max uses"><input name="maxUses" type="number" min={1} className="field w-24" defaultValue={p?.max_uses ?? ''} /></Field>
      <Field label="Starts (Accra time)"><input name="startsAt" type="datetime-local" className="field" defaultValue={toLocalInput(p?.starts_at)} /></Field>
      <Field label="Ends (Accra time)"><input name="endsAt" type="datetime-local" className="field" defaultValue={toLocalInput(p?.ends_at)} /></Field>
      <Field label="Switched on">
        <select name="isActive" defaultValue={p?.is_active === false ? 'false' : 'true'} className="field"><option value="true">On</option><option value="false">Off</option></select>
      </Field>
    </>
  );
}

export default async function Promotions() {
  const { client, user, roles } = await requireStaff('admin');
  const { data: promos, error } = await client.from('promotions')
    .select('id, code, kind, value, min_subtotal_pesewas, max_uses, uses_count, starts_at, ends_at, is_active').is('user_id', null).order('created_at', { ascending: false });
  const now = Date.now();
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Settings</h1>
      <SubNav items={SETTINGS_NAV} current="/settings/promotions" />
      <section className="card flex flex-col gap-3">
        <h2 className="font-bold">Promo codes</h2>
        <p className="text-sm text-ink-subtle">Customers type the code in their cart; checkout applies it on the server. Codes can&apos;t be deleted once made: switch one off instead. Personal thank-you codes are set up under Site &amp; delivery and aren&apos;t listed here.</p>
        {error && <p role="alert">Could not load promo codes.</p>}
        {(promos ?? []).map((p) => (
          <ActionForm key={p.id} action={savePromotion} className="flex flex-wrap items-end gap-2 border-t border-border pt-3">
            <input type="hidden" name="id" value={p.id} />
            <div className="flex min-w-32 flex-col pb-2">
              <span className="font-bold">{p.code}</span>
              <span className="text-xs text-ink-subtle">{state(p, now)} · used {p.uses_count}{p.max_uses ? ` of ${p.max_uses}` : ''} · {p.kind === 'percent' ? `${p.value}% off` : `${formatGHS(p.value)} off`}</span>
            </div>
            <PromoFields p={p} />
            <button className="btn btn-secondary">Save<span className="sr-only"> {p.code}</span></button>
          </ActionForm>
        ))}
        <ActionForm action={savePromotion} className="flex flex-wrap items-end gap-2 rounded-xl bg-cream p-4">
          <Field label="New code" hint="3–20 letters or numbers"><input name="code" required pattern="[A-Za-z0-9]{3,20}" className="field w-36 uppercase" placeholder="XMAS20" /></Field>
          <PromoFields />
          <button className="btn">Add code</button>
        </ActionForm>
      </section>
    </Shell>
  );
}

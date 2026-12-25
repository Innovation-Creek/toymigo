import { offlinePaymentsFrom, paystackFrom } from '@toymigo/core';
import Link from 'next/link';
import { ActionForm } from '@/components/action-form';
import { Field, SETTINGS_NAV, SubNav } from '@/components/form-bits';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { checkPaystack, saveOfflinePayments, savePaystack } from '../actions';

export const metadata = { title: 'Payments' };

const OnOff = ({ name, on }: { name: string; on: boolean }) => (
  <select name={name} defaultValue={String(on)} className="field"><option value="false">Off</option><option value="true">On</option></select>
);

export default async function Payments() {
  const { client, user, roles } = await requireStaff('admin');
  const { data, error } = await client.from('site_settings').select('key, value').in('key', ['offline_payments', 'paystack']);
  const settings = Object.fromEntries((data ?? []).map((r) => [r.key, r.value]));
  const c = offlinePaymentsFrom(settings);
  const paystack = paystackFrom(settings);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Settings</h1>
      <SubNav items={SETTINGS_NAV} current="/settings/payments" />
      {error ? <p role="alert">Could not load the payment settings.</p> : (<>
        <section className="card flex flex-col gap-3">
          <h2 className="font-bold">Online payments (Paystack)</h2>
          <p className="text-sm text-ink-subtle">
            Customers pay on Paystack&apos;s page, and orders are marked paid automatically. <Link href="/help/settings#set-up-online-payments" className="font-semibold text-brand-blue">How this works</Link>
          </p>
          <ActionForm action={savePaystack} className="flex flex-col gap-4">
            <Field label="Pay online" hint="If this is off and no offline way is on, nobody can check out."><select name="enabled" defaultValue={String(paystack.enabled)} className="field max-w-xs"><option value="true">On</option><option value="false">Off</option></select></Field>
            <fieldset className="flex flex-col gap-2 text-sm">
              <legend className="mb-1 font-semibold">Customers can use</legend>
              <label className="flex items-center gap-2"><input type="checkbox" name="mobile_money" defaultChecked={paystack.channels.includes('mobile_money')} /> Mobile Money (MTN MoMo, Telecel Cash, AT Money)</label>
              <label className="flex items-center gap-2"><input type="checkbox" name="card" defaultChecked={paystack.channels.includes('card')} /> Visa and Mastercard</label>
            </fieldset>
            <button className="btn self-start">Save</button>
          </ActionForm>
          <ActionForm action={checkPaystack} className="flex flex-wrap items-center gap-2">
            <button className="btn btn-secondary">Check connection</button>
            <span className="text-sm text-ink-subtle">Shows whether the shop takes real, test or demo payments.</span>
          </ActionForm>
        </section>
        <section className="card flex flex-col gap-3">
          <h2 className="font-bold">Offline payments</h2>
          <p className="text-sm text-ink-subtle">
            Ways to pay without Paystack. An admin confirms each payment on the order after checking the account. <Link href="/help/settings#set-up-offline-payments" className="font-semibold text-brand-blue">How this works</Link>
          </p>
          <ActionForm action={saveOfflinePayments} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-start gap-3">
              <Field label="MoMo or bank transfer" hint="You send the toy after the money arrives."><OnOff name="transfer" on={c?.transfer ?? false} /></Field>
              <Field label="Hold the order for (hours)" hint="1 to 72. Then the stock goes back on sale."><input name="holdHours" type="number" required min={1} max={72} defaultValue={c?.holdHours ?? 24} className="field" /></Field>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <Field label="Pay on delivery" hint="Accra zone only. MoMo at the door."><OnOff name="onDelivery" on={c?.onDelivery ?? false} /></Field>
              <Field label="Largest order for pay on delivery (GH₵)" hint="Delivery fee included."><input name="maxOnDelivery" required inputMode="decimal" defaultValue={c ? (c.maxOnDeliveryPesewas / 100).toFixed(2) : ''} placeholder="5000.00" className="field" /></Field>
            </div>
            <div className="flex flex-wrap items-start gap-3">
              <Field label="MoMo number" hint="Customers see this. Check every digit."><input name="momoNumber" type="tel" required defaultValue={c?.momoNumber} placeholder="024 123 4567" className="field" /></Field>
              <Field label="Name on the MoMo account" hint="Customers check it before they send."><input name="momoName" required minLength={2} maxLength={80} defaultValue={c?.momoName} className="field" /></Field>
            </div>
            <Field label="Bank details (optional)" hint="Bank, branch, account name and number. Customers see this.">
              <textarea name="bankDetails" rows={3} maxLength={300} defaultValue={c?.bankDetails} className="field h-auto max-w-md py-2" />
            </Field>
            <button className="btn self-start">Save</button>
          </ActionForm>
        </section>
      </>)}
    </Shell>
  );
}

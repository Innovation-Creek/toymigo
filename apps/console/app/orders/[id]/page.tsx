import { CARRIER_LABELS, formatGHS, ORDER_STATUS_LABELS, owesOffline, PAYMENT_METHOD_LABELS, STAFF_TRANSITIONS, type CarrierCode, type PaymentMethod } from '@toymigo/core';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ActionForm } from '@/components/action-form';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { confirmOfflinePayment, decideRefund, dispatchOrder, recordWaybill, requestRefund, resolveRefund, setOrderStatus, syncCouriers } from '../actions';

export const metadata = { title: 'Order' };

// Statuses the refunds trigger accepts (supabase/migrations/*_refunds_flow.sql).
const REFUNDABLE: string[] = ['on_hold', 'paid', 'delivery_failed', 'delivered', 'cancelled'];
const REFUND_LABELS: Record<string, string> = {
  requested: 'Waiting for admin approval', approved: 'Approved, sending', rejected: 'Rejected',
  processing: 'Sent to Paystack', processed: 'Refunded', failed: 'Failed (request again)',
};

export default async function OrderDetail({ params }: PageProps<'/orders/[id]'>) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { client, user, roles } = await requireStaff();
  const { data: o } = await client.from('orders')
    .select('*, order_items(*), deliveries(*), order_events(to_status, created_at), payments(reference, status, channel, amount_pesewas, confirmed_by, created_at), refunds(id, amount_pesewas, reason, status, created_at, updated_at)')
    .eq('id', id.data).maybeSingle();
  if (!o) notFound();
  const d = Array.isArray(o.deliveries) ? o.deliveries[0] : o.deliveries;
  const a = o.shipping_address as Record<string, string | number | null>;
  const next = STAFF_TRANSITIONS[o.status] ?? [];
  const paid = o.payments.find((p) => p.status === 'success')?.amount_pesewas ?? 0;
  const refundable = paid - o.refunds.filter((r) => r.status !== 'rejected' && r.status !== 'failed').reduce((sum, r) => sum + r.amount_pesewas, 0);
  const canRequest = roles.includes('support') || roles.includes('admin');
  const isAdmin = roles.includes('admin');
  const offline = o.payment_method !== 'paystack';
  const owes = owesOffline(o);
  const confirmed = o.payments.find((p) => p.confirmed_by);
  const { data: confirmer } = confirmed?.confirmed_by
    ? await client.from('profiles').select('full_name, email').eq('id', confirmed.confirmed_by).maybeSingle() : { data: null };

  return (
    <Shell roles={roles} email={user.email}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold">{o.number} <span className="ml-2 rounded-full bg-tint-yellow px-3 py-1 text-sm">{ORDER_STATUS_LABELS[o.status]}</span></h1>
        <div className="flex flex-wrap gap-2">
          {next.map((to) => (
            <ActionForm key={to} action={setOrderStatus}>
              <input type="hidden" name="orderId" value={o.id} /><input type="hidden" name="to" value={to} />
              <button className={to === 'cancelled' ? 'btn btn-secondary' : 'btn'}>Mark {ORDER_STATUS_LABELS[to].toLowerCase()}</button>
            </ActionForm>
          ))}
        </div>
      </div>
      {offline && (
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">{PAYMENT_METHOD_LABELS[o.payment_method as PaymentMethod]}{owes ? ` · ${formatGHS(o.total_pesewas)} not paid yet` : ''}</h2>
          {confirmed && <p className="text-sm">Payment confirmed by {confirmer?.full_name ?? confirmer?.email ?? 'an admin'} on {new Date(confirmed.created_at).toLocaleString('en-GH')}.</p>}
          {owes && o.payment_method === 'on_delivery' && <p className="text-sm">The customer pays by MoMo when it arrives. Tell the courier not to hand it over until an admin has confirmed the money.</p>}
          {owes && o.reservation_expires_at && <p className="text-sm">Held until {new Date(o.reservation_expires_at).toLocaleString('en-GH')}. Don&apos;t send it before the money is confirmed.</p>}
          {!o.paid_at && o.status === 'payment_failed' && <p className="text-sm">No money came in time, so the stock went back on sale. If it arrives late, you can still confirm it.</p>}
          {isAdmin && (owes || (!o.paid_at && o.status === 'payment_failed')) && (
            <ActionForm action={confirmOfflinePayment} done="Payment confirmed." className="flex flex-wrap items-end gap-2">
              <input type="hidden" name="orderId" value={o.id} />
              <label className="flex flex-col text-sm">Transaction ID<input name="reference" required minLength={3} maxLength={60} className="field" /></label>
              <label className="flex flex-col text-sm">Amount received (GH₵)<input name="amount" required inputMode="decimal" className="field" /></label>
              <button className="btn">Confirm payment</button>
              <p className="w-full text-sm text-ink-subtle">Check the MoMo or bank account itself. A screenshot from the customer isn&apos;t proof.</p>
            </ActionForm>
          )}
          {!isAdmin && owes && <p className="text-sm text-ink-subtle">Only an admin can confirm the payment.</p>}
        </section>
      )}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">Items</h2>
          <table><tbody>
            {o.order_items.map((i) => <tr key={i.id}><td>{i.product_name} · {i.sku}</td><td>× {i.quantity}</td><td>{formatGHS(i.line_total_pesewas)}</td></tr>)}
            <tr><td>Delivery</td><td /><td>{formatGHS(o.delivery_fee_pesewas)}</td></tr>
            {o.discount_pesewas > 0 && <tr><td>Discount</td><td /><td>−{formatGHS(o.discount_pesewas)}</td></tr>}
            <tr><td className="font-bold">Total</td><td /><td className="font-bold">{formatGHS(o.total_pesewas)}</td></tr>
          </tbody></table>
          <p className="text-sm text-ink-subtle">Payments: {o.payments.map((p) => `${p.reference} (${p.status}${p.channel ? `, ${p.channel}` : ''})`).join('; ') || 'none'}</p>
        </section>
        <section className="card flex flex-col gap-2">
          <h2 className="font-bold">Deliver to</h2>
          <p>{a.recipient_name} · {a.recipient_phone}<br />{a.line1}{a.landmark ? `, ${a.landmark}` : ''}<br />{a.city}, {a.region}{a.ghanapost_gps ? ` · ${a.ghanapost_gps}` : ''}</p>
          <h2 className="mt-2 font-bold">Delivery · {CARRIER_LABELS[o.carrier_code as CarrierCode]}</h2>
          {!d && <p className="text-ink-subtle">Created when payment is confirmed.</p>}
          {d && (<>
            <p>Status: <strong>{d.status.replace(/_/g, ' ')}</strong>{d.courier_name ? ` · ${d.courier_name}` : ''}{d.vehicle ? ` · ${d.vehicle}` : ''}{d.waybill_number ? ` · waybill ${d.waybill_number}` : ''}</p>
            {d.carrier_code === 'yango' && d.status === 'pending' && (
              <ActionForm action={dispatchOrder} className="flex flex-wrap gap-2">
                <input type="hidden" name="orderId" value={o.id} />
                <button className="btn" disabled={o.status !== 'ready_for_dispatch'}>Book Yango courier</button>
                {o.status !== 'ready_for_dispatch' && <span className="self-center text-sm text-ink-subtle">Mark it ready for dispatch first.</span>}
              </ActionForm>
            )}
            {d.carrier_code === 'yango' && ['booked', 'picked_up', 'in_transit'].includes(d.status) && (
              <ActionForm action={syncCouriers}><button className="btn btn-secondary">Refresh courier status</button></ActionForm>
            )}
            {d.status === 'awaiting_booking' && (
              <ActionForm action={recordWaybill} className="flex flex-wrap gap-2">
                <input type="hidden" name="deliveryId" value={d.id} /><input type="hidden" name="orderId" value={o.id} />
                <input name="waybill" placeholder="Waybill number" aria-label="Waybill number" required className="field" />
                <input name="cost" placeholder="Cost GH₵ e.g. 120.00" aria-label="Actual cost in cedis" required className="field" />
                <button className="btn">Record waybill</button>
              </ActionForm>
            )}
          </>)}
        </section>
      </div>
      <section className="card flex flex-col gap-2">
        <h2 className="font-bold">Refunds</h2>
        {o.refunds.length === 0 && <p className="text-sm text-ink-subtle">No refunds.</p>}
        {o.refunds.length > 0 && (
          <table><tbody>
            {[...o.refunds].sort((x, y) => x.created_at.localeCompare(y.created_at)).map((r) => (
              <tr key={r.id}>
                <td>{formatGHS(r.amount_pesewas)}</td>
                <td>{r.reason}</td>
                <td>{offline && r.status === 'approved' ? 'Approved: send the money back' : REFUND_LABELS[r.status]}</td>
                <td>
                  {isAdmin && r.status === 'requested' && (
                    <div className="flex gap-2">
                      {(['approved', 'rejected'] as const).map((decision) => (
                        <ActionForm key={decision} action={decideRefund}>
                          <input type="hidden" name="refundId" value={r.id} /><input type="hidden" name="orderId" value={o.id} />
                          <input type="hidden" name="decision" value={decision} />
                          <button className={decision === 'approved' ? 'btn' : 'btn btn-secondary'}>{decision === 'approved' ? (offline ? 'Approve' : 'Approve and send') : 'Reject'}</button>
                        </ActionForm>
                      ))}
                    </div>
                  )}
                  {isAdmin && (offline ? r.status === 'approved' : r.status === 'processing' && Date.now() - Date.parse(r.updated_at) > 30 * 60_000) && (
                    <ActionForm action={resolveRefund} className="flex flex-wrap items-center gap-2">
                      <input type="hidden" name="refundId" value={r.id} /><input type="hidden" name="orderId" value={o.id} />
                      <span className="text-sm text-ink-subtle">{offline ? 'Send it by MoMo or bank yourself, then:' : 'No answer from Paystack. Check its dashboard, then:'}</span>
                      <input name="providerId" placeholder={offline ? 'Transaction ID' : 'Paystack refund ID'} aria-label={offline ? 'Transaction ID (optional)' : 'Paystack refund ID (optional)'} className="field w-40" />
                      <button name="outcome" value="processed" className="btn btn-secondary">It was refunded</button>
                      <button name="outcome" value="failed" className="btn btn-secondary">It failed</button>
                    </ActionForm>
                  )}
                </td>
              </tr>
            ))}
          </tbody></table>
        )}
        {canRequest && paid > 0 && refundable > 0 && REFUNDABLE.includes(o.status) && (
          <ActionForm action={requestRefund} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="orderId" value={o.id} />
            <label className="flex flex-col text-sm">Amount (GH₵, up to {formatGHS(refundable)})
              <input name="amount" required inputMode="decimal" className="field" defaultValue={(refundable / 100).toFixed(2)} />
            </label>
            <label className="flex flex-1 flex-col text-sm">Reason
              <input name="reason" required minLength={3} maxLength={500} className="field" />
            </label>
            <button className="btn btn-secondary">Request refund</button>
          </ActionForm>
        )}
      </section>
      <section className="card">
        <h2 className="mb-2 font-bold">History</h2>
        <ol className="flex flex-col gap-1 text-sm">
          {[...o.order_events].sort((x, y) => x.created_at.localeCompare(y.created_at)).map((e, i) => <li key={i}>{new Date(e.created_at).toLocaleString('en-GH')} · {ORDER_STATUS_LABELS[e.to_status]}</li>)}
        </ol>
      </section>
    </Shell>
  );
}

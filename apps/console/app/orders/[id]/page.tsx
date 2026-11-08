import { CARRIER_LABELS, formatGHS, ORDER_STATUS_LABELS, STAFF_TRANSITIONS, type CarrierCode } from '@toymigo/core';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { ActionForm } from '@/components/action-form';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';
import { dispatchOrder, recordWaybill, setOrderStatus, syncCouriers } from '../actions';

export const metadata = { title: 'Order' };

export default async function OrderDetail({ params }: PageProps<'/orders/[id]'>) {
  const id = z.guid().safeParse((await params).id);
  if (!id.success) notFound();
  const { client, user, roles } = await requireStaff();
  const { data: o } = await client.from('orders')
    .select('*, order_items(*), deliveries(*), order_events(to_status, created_at), payments(reference, status, channel)')
    .eq('id', id.data).maybeSingle();
  if (!o) notFound();
  const d = Array.isArray(o.deliveries) ? o.deliveries[0] : o.deliveries;
  const a = o.shipping_address as Record<string, string | number | null>;
  const next = STAFF_TRANSITIONS[o.status] ?? [];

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
      <section className="card">
        <h2 className="mb-2 font-bold">History</h2>
        <ol className="flex flex-col gap-1 text-sm">
          {[...o.order_events].sort((x, y) => x.created_at.localeCompare(y.created_at)).map((e, i) => <li key={i}>{new Date(e.created_at).toLocaleString('en-GH')} · {ORDER_STATUS_LABELS[e.to_status]}</li>)}
        </ol>
      </section>
    </Shell>
  );
}

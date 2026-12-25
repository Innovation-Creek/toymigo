import { CARRIER_LABELS, formatGHS, ORDER_STATUSES, ORDER_STATUS_LABELS, PAYMENT_METHOD_LABELS, type CarrierCode, type PaymentMethod } from '@toymigo/core';
import Link from 'next/link';
import { z } from 'zod';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';

export const metadata = { title: 'Orders' };

export default async function Orders({ searchParams }: PageProps<'/orders'>) {
  const { client, user, roles } = await requireStaff();
  const sp = await searchParams;
  const status = z.enum(ORDER_STATUSES).safeParse(sp.status);
  const q = typeof sp.q === 'string' ? sp.q.trim().toUpperCase().slice(0, 20) : '';
  let query = client.from('orders').select('id, number, status, total_pesewas, carrier_code, created_at, shipping_address').order('created_at', { ascending: false }).limit(100);
  if (status.success) query = query.eq('status', status.data);
  if (q) query = query.ilike('number', `%${q.replace(/[%_]/g, '')}%`);
  const { data: orders, error } = await query;
  const { data: awaiting } = roles.includes('admin')
    ? await client.from('refunds').select('id, amount_pesewas, reason, orders(id, number)').eq('status', 'requested').order('created_at')
    : { data: [] };
  const { data: unpaid } = roles.includes('admin')
    ? await client.from('orders').select('id, number, status, total_pesewas, payment_method').neq('payment_method', 'paystack').is('paid_at', null)
      .in('status', ['pending_payment', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivery_failed', 'delivered']).order('created_at')
    : { data: [] };
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Orders</h1>
      {!!awaiting?.length && (
        <section className="card flex flex-col gap-2" aria-labelledby="awaiting-refunds">
          <h2 id="awaiting-refunds" className="font-bold">Refunds waiting for your approval</h2>
          <ul className="flex flex-col gap-1">
            {awaiting.map((r) => {
              const order = Array.isArray(r.orders) ? r.orders[0] : r.orders;
              return order && (
                <li key={r.id}>
                  <Link href={`/orders/${order.id}`} className="font-semibold text-brand-blue underline">{order.number}</Link> · {formatGHS(r.amount_pesewas)} · {r.reason}
                </li>
              );
            })}
          </ul>
        </section>
      )}
      {!!unpaid?.length && (
        <section className="card flex flex-col gap-2" aria-labelledby="unpaid-offline">
          <h2 id="unpaid-offline" className="font-bold">Offline payments to confirm</h2>
          <ul className="flex flex-col gap-1">
            {unpaid.map((o) => (
              <li key={o.id}>
                <Link href={`/orders/${o.id}`} className="font-semibold text-brand-blue underline">{o.number}</Link> · {formatGHS(o.total_pesewas)} · {PAYMENT_METHOD_LABELS[o.payment_method as PaymentMethod]} · {ORDER_STATUS_LABELS[o.status]}
              </li>
            ))}
          </ul>
        </section>
      )}
      <form className="flex flex-wrap gap-2">
        <input name="q" defaultValue={q} placeholder="Order number" aria-label="Order number" className="field" />
        <select name="status" defaultValue={status.success ? status.data : ''} aria-label="Status" className="field">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{ORDER_STATUS_LABELS[s]}</option>)}
        </select>
        <button className="btn btn-secondary">Filter</button>
      </form>
      {error && <p role="alert">Could not load orders.</p>}
      <div className="card overflow-x-auto">
        <table>
          <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th>Carrier</th><th>Total</th><th>Placed</th></tr></thead>
          <tbody>
            {(orders ?? []).map((o) => {
              const a = o.shipping_address as { recipient_name?: string; city?: string };
              return (
                <tr key={o.id}>
                  <td><Link href={`/orders/${o.id}`} className="font-semibold text-brand-blue underline">{o.number}</Link></td>
                  <td>{a.recipient_name} · {a.city}</td>
                  <td>{ORDER_STATUS_LABELS[o.status]}</td>
                  <td>{CARRIER_LABELS[o.carrier_code as CarrierCode]}</td>
                  <td>{formatGHS(o.total_pesewas)}</td>
                  <td>{new Date(o.created_at).toLocaleString('en-GH')}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Shell>
  );
}

import { CARRIER_LABELS, type CarrierCode } from '@toymigo/core';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';

export const metadata = { title: 'Fulfilment' };

export default async function Fulfilment() {
  const { client, user, roles } = await requireStaff('fulfilment');
  const [{ data: toBook }, { data: toPack }] = await Promise.all([
    client.from('deliveries').select('id, carrier_code, orders!inner(id, number, status, shipping_address)').eq('status', 'awaiting_booking').order('created_at'),
    client.from('orders').select('id, number, carrier_code, status, payment_method, paid_at').in('status', ['paid', 'packing', 'ready_for_dispatch']).order('paid_at'),
  ]);
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Fulfilment</h1>
      <section className="card">
        <h2 className="mb-2 font-bold">To pack and dispatch</h2>
        <table><thead><tr><th>Order</th><th>Status</th><th>Carrier</th><th>Payment</th></tr></thead><tbody>
          {(toPack ?? []).map((o) => <tr key={o.id}><td><Link className="font-semibold text-brand-blue underline" href={`/orders/${o.id}`}>{o.number}</Link></td><td>{o.status.replace(/_/g, ' ')}</td><td>{CARRIER_LABELS[o.carrier_code as CarrierCode]}</td><td>{o.paid_at ? 'Paid' : 'Pay on delivery'}</td></tr>)}
        </tbody></table>
      </section>
      <section className="card">
        <h2 className="mb-2 font-bold">To book: Speedaf and EMS (enter waybill on the order)</h2>
        <table><thead><tr><th>Order</th><th>Carrier</th><th>Destination</th></tr></thead><tbody>
          {(toBook ?? []).map((d) => {
            const o = d.orders as unknown as { id: string; number: string; shipping_address: { city: string; region: string } };
            return <tr key={d.id}><td><Link className="font-semibold text-brand-blue underline" href={`/orders/${o.id}`}>{o.number}</Link></td><td>{CARRIER_LABELS[d.carrier_code as CarrierCode]}</td><td>{o.shipping_address.city}, {o.shipping_address.region}</td></tr>;
          })}
        </tbody></table>
      </section>
    </Shell>
  );
}

import { formatGHS, ORDER_STATUS_LABELS, type OrderStatus } from '@toymigo/core';
import Link from 'next/link';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';

export default async function Dashboard() {
  const { client, user, roles } = await requireStaff();
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const [{ data: orders }, { count: toBook }] = await Promise.all([
    client.from('orders').select('status, total_pesewas, created_at').gte('created_at', since),
    client.from('deliveries').select('id', { count: 'exact', head: true }).eq('status', 'awaiting_booking'),
  ]);
  const paid = (orders ?? []).filter((o) => !['pending_payment', 'payment_failed', 'cancelled'].includes(o.status));
  const byStatus = (orders ?? []).reduce<Record<string, number>>((m, o) => ({ ...m, [o.status]: (m[o.status] ?? 0) + 1 }), {});
  return (
    <Shell roles={roles} email={user.email}>
      <h1 className="text-2xl font-bold">Last 7 days</h1>
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card"><p className="text-sm text-ink-subtle">Paid orders</p><p className="text-3xl font-bold">{paid.length}</p></div>
        <div className="card"><p className="text-sm text-ink-subtle">Paid revenue</p><p className="text-3xl font-bold">{formatGHS(paid.reduce((n, o) => n + o.total_pesewas, 0))}</p></div>
        <Link href="/fulfilment" className="card"><p className="text-sm text-ink-subtle">To book (Speedaf / EMS)</p><p className="text-3xl font-bold">{toBook ?? 0}</p></Link>
      </div>
      <section className="card">
        <h2 className="mb-2 font-bold">Orders by status</h2>
        <ul className="flex flex-wrap gap-2">
          {Object.entries(byStatus).map(([s, n]) => <li key={s}><Link href={`/orders?status=${s}`} className="rounded-full bg-cream px-3 py-1 text-sm">{ORDER_STATUS_LABELS[s as OrderStatus]} · {n}</Link></li>)}
          {Object.keys(byStatus).length === 0 && <li className="text-ink-subtle">No orders yet.</li>}
        </ul>
      </section>
    </Shell>
  );
}

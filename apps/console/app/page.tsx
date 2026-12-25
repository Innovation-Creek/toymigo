import { CARRIER_LABELS, formatGHS, ORDER_STATUS_LABELS, type CarrierCode, type OrderStatus } from '@toymigo/core';
import Link from 'next/link';
import { z } from 'zod';
import { Shell } from '@/components/shell';
import { requireStaff } from '@/lib/staff';

const reportSchema = z.object({
  days: z.array(z.object({ day: z.string(), orders: z.number(), revenue_pesewas: z.number() })),
  top_products: z.array(z.object({ name: z.string(), units: z.number(), revenue_pesewas: z.number() })),
  carriers: z.array(z.object({ carrier_code: z.string(), orders: z.number() })),
});

export default async function Dashboard() {
  const { client, user, roles } = await requireStaff();
  const since = new Date(Date.now() - 7 * 864e5).toISOString();
  const sales = roles.some((r) => ['admin', 'support', 'fulfilment'].includes(r));
  const [{ data: orders }, { count: toBook }, report] = await Promise.all([
    client.from('orders').select('status, total_pesewas, created_at, payment_method, paid_at').gte('created_at', since),
    client.from('deliveries').select('id', { count: 'exact', head: true }).eq('status', 'awaiting_booking'),
    sales ? client.rpc('sales_report', { p_days: 30 }) : Promise.resolve(null),
  ]);
  const thirty = report && !report.error ? reportSchema.safeParse(report.data) : null;
  if (report?.error) console.error('sales report failed', report.error.message);
  const trend = thirty?.success ? thirty.data : null;
  const peak = Math.max(1, ...(trend?.days.map((d) => d.revenue_pesewas) ?? [1]));
  const paid = (orders ?? []).filter((o) => !['pending_payment', 'payment_failed', 'cancelled'].includes(o.status) && (o.payment_method !== 'on_delivery' || o.paid_at));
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
      {sales && !trend && <p role="alert" className="card">Could not load the 30-day report.</p>}
      {trend && (<>
        <section className="card flex flex-col gap-2" aria-labelledby="trend">
          <h2 id="trend" className="font-bold">Paid sales, last 30 days · {formatGHS(trend.days.reduce((n, d) => n + d.revenue_pesewas, 0))}</h2>
          <div aria-hidden className="flex h-32 items-end gap-0.5">
            {trend.days.map((d) => <div key={d.day} title={`${d.day}: ${formatGHS(d.revenue_pesewas)}`} className="flex-1 rounded-t bg-brand-blue" style={{ height: `${Math.max(2, (d.revenue_pesewas / peak) * 100)}%`, opacity: d.revenue_pesewas ? 1 : 0.2 }} />)}
          </div>
          <details>
            <summary className="cursor-pointer text-sm">Day by day</summary>
            <table className="text-sm"><thead><tr><th>Day</th><th>Orders</th><th>Revenue</th></tr></thead><tbody>
              {trend.days.filter((d) => d.orders > 0).map((d) => <tr key={d.day}><td>{d.day}</td><td>{d.orders}</td><td>{formatGHS(d.revenue_pesewas)}</td></tr>)}
            </tbody></table>
          </details>
        </section>
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card" aria-labelledby="best">
            <h2 id="best" className="mb-2 font-bold">Best sellers, 30 days</h2>
            {trend.top_products.length === 0 ? <p className="text-ink-subtle">No sales yet.</p> : (
              <table className="text-sm"><thead><tr><th>Ride-on</th><th>Units</th><th>Revenue</th></tr></thead><tbody>
                {trend.top_products.map((p) => <tr key={p.name}><td>{p.name}</td><td>{p.units}</td><td>{formatGHS(p.revenue_pesewas)}</td></tr>)}
              </tbody></table>
            )}
          </section>
          <section className="card" aria-labelledby="carriers">
            <h2 id="carriers" className="mb-2 font-bold">Orders by courier, 30 days</h2>
            {trend.carriers.length === 0 ? <p className="text-ink-subtle">No sales yet.</p> : (
              <ul className="flex flex-col gap-1 text-sm">
                {trend.carriers.map((c) => <li key={c.carrier_code}>{CARRIER_LABELS[c.carrier_code as CarrierCode] ?? c.carrier_code} · {c.orders}</li>)}
              </ul>
            )}
          </section>
        </div>
      </>)}
    </Shell>
  );
}

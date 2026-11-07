'use client';
import { getOrder, type Order } from '@toymigo/api';
import { CARRIER_LABELS, formatGHS, type CarrierCode } from '@toymigo/core';
import { useEffect, useState } from 'react';
import { browserClient } from '@/lib/supabase/browser';

// Shows order + delivery status live (Realtime, with a light poll as fallback). Never changes it.
const STEPS = [
  { key: 'paid', label: 'Payment confirmed' },
  { key: 'packing', label: 'Packing your order' },
  { key: 'out_for_delivery', label: 'On the way to you' },
  { key: 'delivered', label: 'Delivered' },
] as const;
const RANK: Record<string, number> = { pending_payment: -1, payment_failed: -1, on_hold: -1, paid: 0, packing: 1, ready_for_dispatch: 1, out_for_delivery: 2, delivery_failed: 2, delivered: 3 };

export function OrderLive({ orderId, initial }: { orderId: string; initial?: Order | null }) {
  const [order, setOrder] = useState<Order | null>(initial ?? null);
  useEffect(() => {
    const supabase = browserClient();
    const refresh = () => getOrder(supabase, orderId).then((o) => o && setOrder(o)).catch(() => undefined);
    void refresh();
    const channel = supabase.channel(`order-${orderId}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${orderId}` }, refresh)
      .subscribe();
    const poll = setInterval(refresh, 5000);
    return () => { clearInterval(poll); void supabase.removeChannel(channel); };
  }, [orderId]);

  if (!order) return <p className="text-ink-subtle">Loading your order…</p>;
  const delivery = Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries;
  const rank = RANK[order.status] ?? -1;
  const waiting = order.status === 'pending_payment';

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite" className="rounded-[24px] bg-surface p-5 shadow-sm">
        <p className="text-sm text-ink-subtle">Order {order.number}</p>
        <p className="font-display text-2xl font-semibold">
          {waiting ? 'Waiting for payment confirmation…' : order.status === 'payment_failed' ? 'Payment not completed'
            : order.status === 'on_hold' ? 'We are checking your payment' : order.status === 'cancelled' ? 'Order cancelled'
            : order.status === 'refunded' ? 'Refunded' : STEPS[Math.max(0, rank)]?.label}
        </p>
        {waiting && <p className="text-sm text-ink-muted">This updates by itself once Paystack confirms. It usually takes a few seconds.</p>}
        {order.status === 'on_hold' && <p className="text-sm text-ink-muted">Our team will contact you shortly.</p>}
      </div>
      {rank >= 0 && (
        <ol className="flex flex-col gap-3">
          {STEPS.map((s, i) => (
            <li key={s.key} className="flex items-center gap-3">
              <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-bold ${i <= rank ? 'bg-success text-white' : 'bg-border text-ink-subtle'}`}>{i + 1}</span>
              <span className={i <= rank ? 'font-semibold' : 'text-ink-subtle'}>{s.label}</span>
            </li>
          ))}
        </ol>
      )}
      {delivery && (
        <div className="rounded-[20px] bg-surface p-4 text-sm">
          <p className="font-semibold">{CARRIER_LABELS[order.carrier_code as CarrierCode]}</p>
          {delivery.courier_name && <p>{delivery.courier_name}{delivery.vehicle ? ` · ${delivery.vehicle}` : ''}</p>}
          {delivery.eta && <p>Arriving around {new Date(delivery.eta).toLocaleTimeString('en-GH', { hour: 'numeric', minute: '2-digit' })}</p>}
          {delivery.waybill_number && <p>Tracking number {delivery.waybill_number}{delivery.tracking_url && <> · <a href={delivery.tracking_url} className="text-brand-blue underline" target="_blank" rel="noopener noreferrer">Track</a></>}</p>}
          {delivery.status === 'awaiting_booking' && <p className="text-ink-muted">We&apos;ll text you the tracking number once it ships.</p>}
        </div>
      )}
      <dl className="flex flex-col gap-1 rounded-[20px] bg-surface p-4 text-sm">
        {order.order_items.map((i) => <div key={i.sku} className="flex justify-between"><dt>{i.product_name} × {i.quantity}</dt><dd>{formatGHS(i.line_total_pesewas)}</dd></div>)}
        <div className="flex justify-between"><dt>Delivery</dt><dd>{formatGHS(order.delivery_fee_pesewas)}</dd></div>
        {order.discount_pesewas > 0 && <div className="flex justify-between"><dt>Promo discount</dt><dd>−{formatGHS(order.discount_pesewas)}</dd></div>}
        <div className="flex justify-between font-bold"><dt>Total</dt><dd>{formatGHS(order.total_pesewas)}</dd></div>
      </dl>
    </div>
  );
}

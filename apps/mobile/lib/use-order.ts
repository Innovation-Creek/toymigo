import { getOrder, type Order } from '@toymigo/api';
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

/** One order kept live via Realtime plus a light poll. The app only reads status; the webhook sets it. */
export function useLiveOrder(id: string | undefined) {
  const [order, setOrder] = useState<Order | null>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    if (!id) return;
    let live = true;
    const refresh = () => getOrder(supabase, id)
      .then((o) => { if (!live) return; if (o) setOrder(o); else setMissing(true); })
      .catch(() => undefined); // keep the last good copy; the next poll retries
    void refresh();
    const ch = supabase.channel(`order-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${id}` }, refresh)
      .subscribe();
    const poll = setInterval(refresh, 5000);
    return () => { live = false; clearInterval(poll); void supabase.removeChannel(ch); };
  }, [id]);
  return { order, missing };
}

/** First item photo of an order line (products embed), for thumbnails. */
export function itemImage(item: Order['order_items'][number]) {
  const media = item.products?.product_media ?? [];
  return [...media].sort((a, b) => a.sort_order - b.sort_order)[0] ?? null;
}

export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GH', { hour: 'numeric', minute: '2-digit' });
export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-GH', { day: 'numeric', month: 'short', year: 'numeric' });

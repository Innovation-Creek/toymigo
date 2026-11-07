import { getOrder, type Order } from '@toymigo/api';
import { CARRIER_LABELS, formatGHS, ORDER_STATUS_LABELS, type CarrierCode } from '@toymigo/core';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { Loading } from '@/components/ui';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const STEPS = ['Payment confirmed', 'Packed & picked up', 'On the way to you', 'Delivered'];
const RANK: Record<string, number> = { paid: 0, packing: 0, ready_for_dispatch: 1, out_for_delivery: 2, delivery_failed: 2, delivered: 3 };

// Live status via Realtime (plus a light poll). The app never sets order status.
export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  useEffect(() => {
    const refresh = () => getOrder(supabase, id).then((o) => o && setOrder(o)).catch(() => undefined);
    void refresh();
    const ch = supabase.channel(`order-${id}`)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${id}` }, refresh)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'deliveries', filter: `order_id=eq.${id}` }, refresh)
      .subscribe();
    const poll = setInterval(refresh, 5000);
    return () => { clearInterval(poll); void supabase.removeChannel(ch); };
  }, [id]);
  if (!order) return <Loading />;
  const d = Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries;
  const rank = RANK[order.status] ?? -1;
  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
      <View style={[ui.card, { gap: 4 }]} accessibilityLiveRegion="polite">
        <Text style={ui.small}>Order {order.number} · {CARRIER_LABELS[order.carrier_code as CarrierCode]}</Text>
        <Text style={[ui.h1, { fontSize: 26 }]}>{order.status === 'pending_payment' ? 'Waiting for payment…' : ORDER_STATUS_LABELS[order.status]}</Text>
        {order.status === 'pending_payment' && <Text style={ui.small}>This updates by itself once Paystack confirms.</Text>}
      </View>
      {rank >= 0 && STEPS.map((s, i) => (
        <View key={s} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', backgroundColor: i <= rank ? colors.success : colors.border }}><Text style={{ color: i <= rank ? '#fff' : colors.inkSubtle, fontFamily: fonts.bold }}>{i + 1}</Text></View>
          <Text style={[ui.body, i <= rank ? { fontFamily: fonts.semibold } : { color: colors.inkSubtle }]}>{s}</Text>
        </View>
      ))}
      {d && (d.courier_name || d.waybill_number || d.status === 'awaiting_booking') && (
        <View style={[ui.card, { gap: 4 }]}>
          {d.courier_name && <Text style={{ fontFamily: fonts.semibold }}>{d.courier_name}</Text>}
          {d.vehicle && <Text style={ui.small}>Yango courier · {d.vehicle}</Text>}
          {d.eta && <Text style={ui.small}>Arriving around {new Date(d.eta).toLocaleTimeString('en-GH', { hour: 'numeric', minute: '2-digit' })}</Text>}
          {d.waybill_number && <Text style={ui.small}>Tracking number {d.waybill_number}</Text>}
          {d.tracking_url && <Pressable accessibilityRole="link" onPress={() => d.tracking_url && Linking.openURL(d.tracking_url)}><Text style={{ color: colors.brandBlue, fontFamily: fonts.semibold }}>Track with the courier</Text></Pressable>}
          {d.status === 'awaiting_booking' && <Text style={ui.small}>We&apos;ll text you the tracking number once it ships.</Text>}
        </View>
      )}
      <View style={[ui.card, { gap: 4 }]}>
        {order.order_items.map((i) => <View key={i.sku} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.body}>{i.product_name} × {i.quantity}</Text><Text style={ui.body}>{formatGHS(i.line_total_pesewas)}</Text></View>)}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Delivery</Text><Text style={ui.muted}>{formatGHS(order.delivery_fee_pesewas)}</Text></View>
        {order.discount_pesewas > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Promo discount</Text><Text style={ui.muted}>−{formatGHS(order.discount_pesewas)}</Text></View>}
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.bold }}>Total</Text><Text style={{ fontFamily: fonts.bold }}>{formatGHS(order.total_pesewas)}</Text></View>
      </View>
      <Text style={[ui.small, { textAlign: 'center' }]}>Need help? Contact ToyMigo.</Text>
    </ScrollView>
  );
}

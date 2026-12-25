import { getPublicSettings, type Order } from '@toymigo/api';
import { CARRIER_LABELS, formatGHS, offlinePaymentsFrom, ORDER_STATUS_LABELS, owesOffline, type CarrierCode } from '@toymigo/core';
import { router, useLocalSearchParams } from 'expo-router';
import { Linking, Pressable, ScrollView, Text, View } from 'react-native';
import { CheckIcon, MessageIcon, PhoneIcon, UserIcon } from '@/components/icons';
import { CircleButton, Loading, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatTime, useLiveOrder } from '@/lib/use-order';
import { colors, fonts, ui } from '@/lib/theme';

// Timeline steps, with the order event whose time each one shows.
const STEPS = [
  { label: 'Payment confirmed', event: 'paid' },
  { label: 'Packed & picked up', event: 'out_for_delivery' },
  { label: 'On the way to you', event: 'out_for_delivery' },
  { label: 'Delivered', event: 'delivered' },
] as const;
// Last completed step per status; the step after it is "now".
const DONE_UP_TO: Record<string, number> = { paid: 0, packing: 0, on_hold: 0, ready_for_dispatch: 0, out_for_delivery: 1, delivery_failed: 1, delivered: 3 };

/** How to pay an offline order (AD-27), until staff confirm the money. */
function PaymentDue({ order }: { order: Order }) {
  const { data: account, loading } = useData(async () => offlinePaymentsFrom(await getPublicSettings(supabase)), []);
  const atDoor = order.payment_method === 'on_delivery';
  const rows = account ? [
    ['MoMo number', account.momoNumber], ['Name', account.momoName],
    ...(!atDoor && account.bankDetails ? [['Bank', account.bankDetails]] : []), ['Reference', order.number],
  ] : [];
  const until = order.reservation_expires_at
    ? ` before ${new Date(order.reservation_expires_at).toLocaleString('en-GH', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}` : '';
  return (
    <View style={{ backgroundColor: colors.tintYellow, borderRadius: 20, padding: 16, gap: 8 }}>
      <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{atDoor ? 'Pay when it arrives' : 'Send your payment'}: {formatGHS(order.total_pesewas)}</Text>
      {rows.map(([k, v]) => (
        <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
          <Text style={ui.small}>{k}</Text><Text selectable style={{ fontFamily: fonts.semibold, color: colors.ink, flexShrink: 1, textAlign: 'right' }}>{v}</Text>
        </View>
      ))}
      {!loading && !account && <Text accessibilityRole="alert" style={ui.body}>We couldn&apos;t load the payment details. Open this order again, or contact us.</Text>}
      <Text style={ui.small}>{atDoor ? 'Send the exact amount by Mobile Money before you take the toy. Don’t give cash to the courier.'
        : `Send the exact amount${until}. We check payments by hand, so this screen can take a while to change.`} Check that the name matches before you send.</Text>
    </View>
  );
}

export default function OrderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { order } = useLiveOrder(id);
  if (!order) return <Screen><Loading /></Screen>;
  const d = Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries;
  const rank = DONE_UP_TO[order.status] ?? -1;
  const carrier = CARRIER_LABELS[order.carrier_code as CarrierCode];
  const at = (status: string) => order.order_events.filter((e) => e.to_status === status).map((e) => e.created_at).sort()[0];
  const minutes = d?.eta ? Math.max(1, Math.round((new Date(d.eta).getTime() - Date.now()) / 60000)) : null;
  const headline = order.status === 'pending_payment' ? 'Waiting for payment…'
    : order.status === 'out_for_delivery' ? (minutes ? `Arriving in ${minutes} min` : 'On the way')
    : order.status === 'paid' || order.status === 'packing' ? 'We’re packing your order'
    : order.status === 'ready_for_dispatch' ? 'Ready for the courier'
    : ORDER_STATUS_LABELS[order.status];
  const phone = d?.courier_phone;

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
        <ScreenHeader title={`Order ${order.number}`} onBack={() => (router.canGoBack() ? router.back() : router.replace('/orders'))} />
        {owesOffline(order) && <PaymentDue order={order} />}
        <View style={{ backgroundColor: colors.surface, borderRadius: 28, padding: 20, gap: 16 }}>
          <View accessibilityLiveRegion="polite" style={{ gap: 2 }}>
            <Text style={ui.small}>{ORDER_STATUS_LABELS[order.status]} · {carrier} Delivery</Text>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 24, color: colors.brandBlue }}>{headline}</Text>
            {order.status === 'pending_payment' && order.payment_method === 'paystack' && <Text style={ui.small}>This updates by itself once Paystack confirms.</Text>}
          </View>

          {rank >= 0 && (
            <View accessibilityLabel="Delivery progress" style={{ gap: 0 }}>
              {STEPS.map((s, i) => {
                const done = i <= rank;
                const current = i === rank + 1;
                const when = done ? at(s.event) : undefined;
                const right = when ? formatTime(when) : current ? 'Now' : i === 3 && d?.eta ? `ETA ${formatTime(d.eta)}` : '';
                return (
                  <View key={s.label} style={{ flexDirection: 'row', gap: 12, minHeight: 40 }}>
                    <View style={{ alignItems: 'center', width: 22 }}>
                      <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center',
                        backgroundColor: done ? colors.success : current ? colors.accent : colors.surface, borderWidth: done ? 0 : 2, borderColor: current ? '#FFE48A' : colors.borderStrong }}>
                        {done && <CheckIcon color="#FFFFFF" size={13} strokeWidth={3} />}
                      </View>
                      {i < STEPS.length - 1 && <View style={{ flex: 1, width: 2, backgroundColor: i <= rank ? colors.success : colors.border }} />}
                    </View>
                    <Text style={[ui.body, { flex: 1, paddingTop: 1 }, current ? { fontFamily: fonts.semibold } : !done && { color: colors.inkSubtle }]}>{i === 0 && order.payment_method === 'on_delivery' ? 'Order placed' : s.label}</Text>
                    <Text style={[ui.small, { paddingTop: 2 }]}>{right}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {d && (d.courier_name || d.waybill_number || d.status === 'awaiting_booking') && (
            <View style={{ backgroundColor: colors.cream, borderRadius: 20, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#E3ECF9', alignItems: 'center', justifyContent: 'center' }}><UserIcon color={colors.brandBlue} size={22} /></View>
              <View style={{ flex: 1, gap: 2 }}>
                {d.courier_name && <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{d.courier_name}</Text>}
                {d.courier_name && <Text style={ui.small}>{[`${carrier} courier`, d.vehicle].filter(Boolean).join(' · ')}</Text>}
                {d.waybill_number && <Text style={ui.small}>Tracking number {d.waybill_number}</Text>}
                {d.status === 'awaiting_booking' && <Text style={ui.small}>We&apos;ll text you the tracking number once it ships.</Text>}
                {d.tracking_url && <Pressable accessibilityRole="link" onPress={() => d.tracking_url && void Linking.openURL(d.tracking_url)}><Text style={{ color: colors.brandBlue, fontFamily: fonts.semibold, fontSize: 13 }}>Track with the courier</Text></Pressable>}
              </View>
              {phone && (<>
                <CircleButton label="Message courier" onPress={() => void Linking.openURL(`sms:${phone}`)}><MessageIcon color={colors.ink} size={18} /></CircleButton>
                <CircleButton label="Call courier" tone="blue" onPress={() => void Linking.openURL(`tel:${phone}`)}><PhoneIcon color="#FFFFFF" size={18} /></CircleButton>
              </>)}
            </View>
          )}
        </View>

        <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 6 }}>
          {order.order_items.map((i) => <View key={i.sku} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.body}>{i.product_name} × {i.quantity}</Text><Text style={ui.body}>{formatGHS(i.line_total_pesewas)}</Text></View>)}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Delivery</Text><Text style={ui.muted}>{formatGHS(order.delivery_fee_pesewas)}</Text></View>
          {order.discount_pesewas > 0 && <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>Promo discount</Text><Text style={ui.muted}>−{formatGHS(order.discount_pesewas)}</Text></View>}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={{ fontFamily: fonts.bold }}>Total</Text><Text style={{ fontFamily: fonts.bold }}>{formatGHS(order.total_pesewas)}</Text></View>
        </View>
        <Text style={[ui.small, { textAlign: 'center' }]}>
          Delivered by our partner {carrier} · Need help? <Text accessibilityRole="link" onPress={() => router.push('/info/help')} style={{ color: colors.brandBlue, textDecorationLine: 'underline', fontFamily: fonts.semibold }}>Contact ToyMigo</Text>
        </Text>
      </ScrollView>
    </Screen>
  );
}

import { CARRIER_LABELS, formatGHS, type CarrierCode } from '@toymigo/core';
import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { CheckIcon, CloseIcon, TruckIcon } from '@/components/icons';
import { PrimaryButton, Screen } from '@/components/ui';
import { useSession } from '@/lib/hooks';
import { registerForPush } from '@/lib/push';
import { useLiveOrder } from '@/lib/use-order';
import { colors, fonts, ui } from '@/lib/theme';

const CHANNEL_LABEL: Record<string, string> = { mobile_money: 'Mobile Money', card: 'Card', bank: 'Bank', ussd: 'USSD', bank_transfer: 'Bank transfer' };
const PAID = new Set(['paid', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'delivered']);

/** Paystack returns here. Shows "confirming" until the verified webhook marks the order paid. */
export default function PaymentComplete() {
  const { order: id } = useLocalSearchParams<{ order?: string }>();
  const valid = !!id && /^[0-9a-f-]{36}$/i.test(id);
  const { order, missing } = useLiveOrder(valid ? id : undefined);
  const userId = useSession()?.user.id;
  const paid = order && PAID.has(order.status);
  // Ask for notifications when they clearly help: right after paying, for delivery updates.
  useEffect(() => {
    if (!paid || !userId) return;
    registerForPush(userId, true).catch((e: unknown) => console.warn('push registration failed', e instanceof Error ? e.message : e));
  }, [paid, userId]);
  if (!valid || missing) return <Redirect href="/orders" />;

  const failed = order && (order.status === 'payment_failed' || order.status === 'cancelled');
  const carrier = order ? CARRIER_LABELS[order.carrier_code as CarrierCode] : '';
  const payment = order?.payments.find((p) => p.status === 'success') ?? order?.payments[0];
  const delivery = order && (Array.isArray(order.deliveries) ? order.deliveries[0] : order.deliveries);
  const items = order?.order_items.reduce((n, i) => n + i.quantity, 0) ?? 0;
  const rows = ([
    ['Sold by', 'Direct Source Africa Ltd'],
    ['Order number', order?.number],
    ['Paystack reference', payment?.reference],
    ['Paid with', payment?.channel ? CHANNEL_LABEL[payment.channel] ?? payment.channel : null],
    ['Items', `${items} ride-on${items === 1 ? '' : 's'}`],
    ['Delivery by', carrier],
    ['Estimated arrival', delivery?.eta ? new Date(delivery.eta).toLocaleString('en-GH', { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : null],
  ] satisfies [string, string | null | undefined][]).flatMap(([k, v]) => (v ? [[k, v] as const] : []));

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingTop: 40, paddingBottom: 48, alignItems: 'stretch' }]}>
        <View style={{ alignItems: 'center', gap: 14 }}>
          <View style={{ width: 136, height: 136, borderRadius: 68, backgroundColor: failed ? '#FBE3DA' : '#DDEEE6', alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: failed ? colors.brandOrange : paid ? colors.success : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
              {paid ? <CheckIcon color="#FFFFFF" size={40} strokeWidth={3} /> : failed ? <CloseIcon color="#FFFFFF" size={36} strokeWidth={3} /> : <ActivityIndicator color={colors.success} size="large" accessibilityLabel="Confirming payment" />}
            </View>
          </View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={{ fontFamily: fonts.display, fontSize: 26, color: colors.brandBlue, textAlign: 'center' }}>
            {paid ? 'Payment successful' : failed ? 'Payment didn’t go through' : 'Confirming your payment…'}
          </Text>
          <Text style={[ui.body, { color: colors.inkMuted, textAlign: 'center', lineHeight: 22 }]}>
            {paid ? `Thank you! We're packing your ride-on${items === 1 ? '' : 's'}${order?.carrier_code === 'yango' ? ' and booking a Yango courier' : ` for ${carrier}`}. Your receipt is in My orders.`
              : failed ? 'No money was taken for this order. You can try again from your cart.'
              : 'This updates by itself once Paystack confirms. Approve the Mobile Money prompt on your phone if you haven’t yet.'}
          </Text>
        </View>

        {order && (
          <View accessibilityLabel="Receipt" style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingBottom: 10, borderBottomWidth: 1, borderColor: '#EFE6D6' }}>
              <Text style={ui.muted}>{paid ? 'Amount paid' : 'Amount'}</Text>
              <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ink }}>{formatGHS(order.total_pesewas)}</Text>
            </View>
            {rows.map(([k, v]) => (
              <View key={k} style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
                <Text style={[ui.small, { fontSize: 13 }]}>{k}</Text><Text style={{ fontFamily: fonts.semibold, fontSize: 13, color: colors.ink, flexShrink: 1, textAlign: 'right' }}>{v}</Text>
              </View>
            ))}
          </View>
        )}

        {failed ? (
          <PrimaryButton label="Back to cart" onPress={() => router.replace('/(tabs)/cart')} />
        ) : (
          <PrimaryButton label="Track my order" icon={<TruckIcon color={colors.ink} size={20} />} disabled={!order} onPress={() => order && router.replace(`/order/${order.id}`)} />
        )}
        <PrimaryButton label="Continue shopping" variant="outline" onPress={() => router.replace('/(tabs)')} />
      </ScrollView>
    </Screen>
  );
}

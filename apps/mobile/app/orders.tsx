import { listOrders, type Order } from '@toymigo/api';
import { CARRIER_LABELS, formatGHS, ORDER_STATUS_LABELS, type CarrierCode } from '@toymigo/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { TruckIcon } from '@/components/icons';
import { ErrorText, Loading, PrimaryButton, Screen, ScreenHeader, Segmented, TINTS, productImage } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatDate, formatTime, itemImage } from '@/lib/use-order';
import { colors, fonts, ui } from '@/lib/theme';

const COMPLETED = new Set(['delivered', 'refunded', 'cancelled', 'payment_failed']);
const delivery = (o: Order) => (Array.isArray(o.deliveries) ? o.deliveries[0] : o.deliveries);
const count = (o: Order) => o.order_items.reduce((n, i) => n + i.quantity, 0);

function Thumb({ item, index, size = 64 }: { item: Order['order_items'][number]; index: number; size?: number }) {
  const img = itemImage(item);
  return (
    <View style={{ width: size, height: size * 0.9, borderRadius: 12, backgroundColor: TINTS[index % 4], overflow: 'hidden' }}>
      {img && <Image source={productImage(img.storage_path)} accessibilityLabel={img.alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
    </View>
  );
}

function ActiveCard({ o }: { o: Order }) {
  const d = delivery(o);
  const carrier = CARRIER_LABELS[o.carrier_code as CarrierCode];
  const n = count(o);
  const track = o.status === 'pending_payment' ? (o.payment_method === 'transfer' ? 'See how to pay' : 'Check payment') : d?.eta ? `Track delivery · arriving ${formatTime(d.eta)}` : 'Track order';
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 12 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
        <View>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>{o.number}</Text>
          <Text style={ui.small}>{o.paid_at ? `Paid${o.payment_method === 'paystack' ? ' via Paystack' : ''} · ${formatDate(o.paid_at)}` : `Placed ${formatDate(o.created_at)}`}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: '#FFF1C2', paddingHorizontal: 10, height: 28, borderRadius: 14 }}>
          <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#E0A800' }} />
          <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: '#7A5A00' }}>{ORDER_STATUS_LABELS[o.status]}</Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>{o.order_items.slice(0, 4).map((i, k) => <Thumb key={i.sku} item={i} index={k} />)}</View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={ui.small}>{n} ride-on{n === 1 ? '' : 's'} · {carrier} delivery</Text>
        <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.ink }}>{formatGHS(o.total_pesewas)}</Text>
      </View>
      <PrimaryButton label={track} icon={<TruckIcon color={colors.ink} size={20} />} onPress={() => router.push(`/order/${o.id}`)} />
    </View>
  );
}

function DoneRow({ o, onBuyAgain }: { o: Order; onBuyAgain: () => void }) {
  const first = o.order_items[0];
  const more = o.order_items.length - 1;
  const when = o.status === 'delivered' ? `Delivered ${formatDate(o.order_events.find((e) => e.to_status === 'delivered')?.created_at ?? o.created_at)}` : ORDER_STATUS_LABELS[o.status];
  return (
    <Pressable onPress={() => router.push(`/order/${o.id}`)} accessibilityRole="link" accessibilityLabel={`${o.number}, ${when}`}
      style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 12, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      {first && <Thumb item={first} index={2} size={72} />}
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{first?.product_name}{more > 0 ? ` +${more}` : ''}</Text>
        <Text style={ui.small}>{o.number} · {when}</Text>
        <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink }}>{formatGHS(o.total_pesewas)}</Text>
      </View>
      <Pressable onPress={onBuyAgain} accessibilityRole="button" accessibilityLabel={`Buy ${first?.product_name ?? 'these'} again`}
        style={{ height: 40, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1.5, borderColor: colors.brandBlue, justifyContent: 'center' }}>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.brandBlue }}>Buy again</Text>
      </Pressable>
    </Pressable>
  );
}

export default function Orders() {
  const { data, error } = useData(() => listOrders(supabase));
  const add = useCart((s) => s.add);
  const [tab, setTab] = useState<'active' | 'completed'>('active');
  const active = (data ?? []).filter((o) => !COMPLETED.has(o.status));
  const completed = (data ?? []).filter((o) => COMPLETED.has(o.status));
  const delivered = completed.filter((o) => o.status === 'delivered');
  const buyAgain = (o: Order) => { o.order_items.forEach((i) => add(i.variant_id, i.quantity)); router.navigate('/(tabs)/cart'); };

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 48 }]}>
        <ScreenHeader title="My Orders" backLabel="Back to profile" />
        <Segmented label="Order status" value={tab} onChange={setTab}
          options={[{ value: 'active', label: `Active (${active.length})` }, { value: 'completed', label: `Completed (${completed.length})` }]} />
        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data && tab === 'active' && (<>
          {active.length === 0 && <Text style={ui.muted}>No orders on the way right now.</Text>}
          {active.map((o) => <ActiveCard key={o.id} o={o} />)}
          {delivered.length > 0 && (<>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink, marginTop: 8 }}>Recently delivered</Text>
            {delivered.slice(0, 2).map((o) => <DoneRow key={o.id} o={o} onBuyAgain={() => buyAgain(o)} />)}
          </>)}
        </>)}
        {data && tab === 'completed' && (completed.length === 0 ? <Text style={ui.muted}>Delivered orders will show here.</Text>
          : completed.map((o) => <DoneRow key={o.id} o={o} onBuyAgain={() => buyAgain(o)} />))}
      </ScrollView>
    </Screen>
  );
}

import { listOrders } from '@toymigo/api';
import { formatGHS, ORDER_STATUS_LABELS } from '@toymigo/core';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ErrorText, Loading } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Orders() {
  const { data, error } = useData(() => listOrders(supabase));
  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { gap: 10, paddingBottom: 48 }]}>
      {error && <ErrorText>{error}</ErrorText>}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Text style={ui.muted}>No orders yet.</Text>}
      {data?.map((o) => (
        <Pressable key={o.id} onPress={() => router.push(`/order/${o.id}`)} accessibilityRole="link" style={([ui.card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }])}>
            <View><Text style={{ fontFamily: fonts.semibold }}>{o.number}</Text><Text style={ui.small}>{o.order_items.length} ride-on{o.order_items.length > 1 ? 's' : ''} · {new Date(o.created_at).toLocaleDateString('en-GH')}</Text></View>
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Text style={[ui.small, { backgroundColor: colors.tintYellow, color: colors.ink, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12, overflow: 'hidden' }]}>{ORDER_STATUS_LABELS[o.status]}</Text>
              <Text style={{ fontFamily: fonts.bold }}>{formatGHS(o.total_pesewas)}</Text>
            </View>
          </Pressable>
      ))}
    </ScrollView>
  );
}

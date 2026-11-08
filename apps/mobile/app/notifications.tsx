import { listNotifications, markAllNotificationsRead } from '@toymigo/api';
import { router } from 'expo-router';
import { useState, type ComponentType } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { BellIcon, BoxIcon, CheckIcon, TagIcon, TruckIcon } from '@/components/icons';
import { ErrorText, IconTile, Loading, Screen, ScreenHeader } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { formatDate, formatTime } from '@/lib/use-order';
import { colors, fonts, tiles, ui } from '@/lib/theme';

const KIND: Record<string, [ComponentType<{ color: string; size?: number }>, readonly [string, string]]> = {
  order_out_for_delivery: [TruckIcon, tiles.peach], order_paid: [CheckIcon, tiles.green],
  order_delivered: [BoxIcon, tiles.blue], order_refunded: [TagIcon, tiles.yellow],
};
const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export default function Notifications() {
  const { data, error, reload } = useData(() => listNotifications(supabase));
  const [markError, setMarkError] = useState<string | null>(null);
  const groups = [
    { title: 'Today', items: (data ?? []).filter((n) => isToday(n.created_at)) },
    { title: 'Earlier', items: (data ?? []).filter((n) => !isToday(n.created_at)) },
  ].filter((g) => g.items.length);

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 12, paddingBottom: 48 }]}>
        <ScreenHeader title="Notifications" backLabel="Back to home" right={!!data?.some((n) => !n.read_at) && (
          <Pressable accessibilityRole="button" hitSlop={8} onPress={() => { markAllNotificationsRead(supabase).then(reload, () => setMarkError('Could not mark them read. Please try again.')); }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.brandBlue }}>Mark all read</Text>
          </Pressable>
        )} />
        {(error ?? markError) && <ErrorText>{error ?? markError}</ErrorText>}
        {!data && !error && <Loading />}
        {data?.length === 0 && <Text style={ui.muted}>No notifications yet. Order updates will appear here.</Text>}
        {groups.map((g) => (
          <View key={g.title} style={{ gap: 10 }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 16, color: colors.inkSubtle, marginTop: 4 }}>{g.title}</Text>
            {g.items.map((n) => {
              const orderId = (n.data as { order_id?: string } | null)?.order_id;
              const [Icon, tone] = KIND[n.kind] ?? [BellIcon, tiles.lavender];
              const unread = !n.read_at;
              return (
                <Pressable key={n.id} accessibilityRole="button" accessibilityLabel={`${unread ? 'Unread. ' : ''}${n.title}. ${n.body}`} disabled={!orderId}
                  onPress={() => orderId && router.push(`/order/${orderId}`)}
                  style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 14, flexDirection: 'row', gap: 12, borderWidth: 2, borderColor: unread && g.title === 'Today' ? colors.accent : 'transparent' }}>
                  <IconTile tone={tone} size={44}>{(c) => <Icon color={c} size={20} />}</IconTile>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink, flex: 1 }}>{n.title}</Text>
                      <Text style={ui.small}>{isToday(n.created_at) ? formatTime(n.created_at) : formatDate(n.created_at)}</Text>
                      {unread && <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: colors.brandOrange, marginTop: 4 }} />}
                    </View>
                    <Text style={[ui.body, { fontSize: 14, color: colors.inkMuted }]}>{n.body}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </ScrollView>
    </Screen>
  );
}

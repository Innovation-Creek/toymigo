import { listNotifications, markAllNotificationsRead } from '@toymigo/api';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { ErrorText, Loading } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Notifications() {
  const { data, error, reload } = useData(() => listNotifications(supabase));
  return (
    <ScrollView style={ui.screen} contentContainerStyle={[ui.pad, { gap: 10, paddingBottom: 48 }]}>
      {!!data?.some((n) => !n.read_at) && (
        <Pressable accessibilityRole="button" onPress={async () => { await markAllNotificationsRead(supabase); reload(); }} style={{ alignSelf: 'flex-end', padding: 8 }}>
          <Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>Mark all read</Text>
        </Pressable>
      )}
      {error && <ErrorText>{error}</ErrorText>}
      {!data && !error && <Loading />}
      {data?.length === 0 && <Text style={ui.muted}>No notifications yet. Order updates will appear here.</Text>}
      {data?.map((n) => {
        const orderId = (n.data as { order_id?: string } | null)?.order_id;
        return (
          <Pressable key={n.id} accessibilityRole="button" disabled={!orderId} onPress={() => orderId && router.push(`/order/${orderId}`)}
            style={[ui.card, { flexDirection: 'row', gap: 10 }]}>
            <View style={{ width: 8, height: 8, borderRadius: 4, marginTop: 6, backgroundColor: n.read_at ? 'transparent' : colors.brandOrange }} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold }}>{n.title}</Text>
              <Text style={ui.muted}>{n.body}</Text>
              <Text style={ui.small}>{new Date(n.created_at).toLocaleString('en-GH')}</Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

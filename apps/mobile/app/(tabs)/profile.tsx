import { getProfile } from '@toymigo/api';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui';
import { useData, useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const Row = ({ href, label }: { href: '/orders' | '/notifications' | '/info/delivery' | '/info/terms' | '/info/privacy'; label: string }) => (
  <Pressable onPress={() => router.push(href)} accessibilityRole="link" style={{ paddingVertical: 16, flexDirection: 'row', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: colors.border }}>
      <Text style={ui.body}>{label}</Text><Text style={ui.muted}>›</Text>
    </Pressable>
);

export default function Profile() {
  const session = useSession();
  const { data: profile } = useData(async () => (session ? getProfile(supabase) : null), [session?.user.id]);
  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120, paddingTop: 8 }]}>
        <Text accessibilityRole="header" style={ui.h1}>Profile</Text>
        {session === null ? (
          <View style={[ui.card, { gap: 12 }]}>
            <Text style={ui.muted}>Log in to track orders and save your addresses.</Text>
            <PrimaryButton label="Log in or create account" onPress={() => router.push('/login')} />
          </View>
        ) : (
          <View style={[ui.card, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
            <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: '#E7DCF5', alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: '#4A3A6B' }}>{(profile?.full_name ?? session?.user.email ?? '?').slice(0, 2).toUpperCase()}</Text>
            </View>
            <View><Text style={{ fontFamily: fonts.semibold, fontSize: 17 }}>{profile?.full_name ?? 'ToyMigo parent'}</Text><Text style={ui.small}>{profile?.phone ?? session?.user.email}</Text></View>
          </View>
        )}
        <View style={[ui.card, { paddingVertical: 0 }]}>
          <Row href="/orders" label="My orders" />
          <Row href="/notifications" label="Notifications" />
          <Row href="/info/delivery" label="Delivery" />
          <Row href="/info/terms" label="Terms of service" />
          <Row href="/info/privacy" label="Privacy policy" />
        </View>
        {session && (
          <Pressable accessibilityRole="button" onPress={() => supabase.auth.signOut()} style={ui.secondary}><Text style={{ fontFamily: fonts.semibold }}>Log out</Text></Pressable>
        )}
        <Text style={[ui.small, { textAlign: 'center' }]}>ToyMigo is owned and operated by Direct Source Africa Limited</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

import { getProfile, listAddresses, listNotifications, listOrders, listWishlist } from '@toymigo/api';
import { router, type Href } from 'expo-router';
import type { ComponentType } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellIcon, CardIcon, CartIcon, ChevronIcon, HelpIcon, PinIcon, SettingsIcon } from '@/components/icons';
import { Avatar, CircleButton, IconTile, ListCard, PrimaryButton } from '@/components/ui';
import { useData, useSession } from '@/lib/hooks';
import { signOut } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { colors, fonts, tiles, ui } from '@/lib/theme';

const ACTIVE = new Set(['paid', 'packing', 'ready_for_dispatch', 'out_for_delivery', 'on_hold', 'delivery_failed']);

function Row({ icon: Icon, tone, label, sub, href, badge }:
  { icon: ComponentType<{ color: string; size?: number }>; tone: readonly [string, string]; label: string; sub?: string; href?: Href; badge?: number }) {
  return (
    <Pressable onPress={href ? () => router.push(href) : undefined} disabled={!href} accessibilityRole={href ? 'link' : 'text'}
      accessibilityLabel={[label, sub, badge ? `${badge} new` : null].filter(Boolean).join(', ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <IconTile tone={tone} size={36}>{(c) => <Icon color={c} size={18} />}</IconTile>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.ink }}>{label}</Text>
        {sub && <Text style={ui.small}>{sub}</Text>}
      </View>
      {!!badge && <View style={{ minWidth: 22, height: 22, borderRadius: 11, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.bold, fontSize: 12 }}>{badge}</Text></View>}
      {href && <ChevronIcon color={colors.ink} size={18} />}
    </Pressable>
  );
}

export default function Profile() {
  const session = useSession();
  const { data } = useData(async () => {
    if (!session) return null;
    const [profile, orders, saved, addresses, notes] = await Promise.all([
      getProfile(supabase), listOrders(supabase), listWishlist(supabase), listAddresses(supabase), listNotifications(supabase)]);
    return { profile, active: orders.filter((o) => ACTIVE.has(o.status)).length, saved: saved.length, addresses: addresses.length, unread: notes.filter((n) => !n.read_at).length };
  }, [session?.user.id]);
  const name = data?.profile?.full_name ?? 'ToyMigo parent';
  const stats: [number, string][] = data ? [[data.active, data.active === 1 ? 'Active order' : 'Active orders'], [data.saved, 'Saved rides'], [data.addresses, data.addresses === 1 ? 'Address' : 'Addresses']] : [];

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 120, paddingTop: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 32, color: colors.brandBlue, letterSpacing: -0.3 }}>Profile</Text>
          {session && <CircleButton label="Settings" onPress={() => router.push('/settings')}><SettingsIcon color={colors.ink} size={20} /></CircleButton>}
        </View>

        {session === null ? (
          <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, gap: 12 }}>
            <Text style={ui.muted}>Log in to track orders, save ride-ons and keep your addresses.</Text>
            <PrimaryButton label="Log in or create account" onPress={() => router.push('/login')} />
          </View>
        ) : (<>
          <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 14, alignItems: 'center' }}>
            <Avatar name={data?.profile?.full_name ?? session?.user.email} size={64} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 18, color: colors.ink }}>{name}</Text>
              <Text style={ui.small}>{data?.profile?.phone ?? session?.user.email}</Text>
            </View>
            <Pressable onPress={() => router.push('/edit-profile')} accessibilityRole="button" accessibilityLabel="Edit profile"
              style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, backgroundColor: colors.cream, justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.brandBlue }}>Edit</Text>
            </Pressable>
          </View>
          {stats.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {stats.map(([n, label]) => (
                <View key={label} accessibilityLabel={`${n} ${label}`} style={{ flex: 1, backgroundColor: colors.surface, borderRadius: 18, paddingVertical: 14, alignItems: 'center', gap: 2 }}>
                  <Text style={{ fontFamily: fonts.displayBold, fontSize: 22, color: colors.brandOrange }}>{n}</Text>
                  <Text style={[ui.small, { color: colors.inkMuted }]}>{label}</Text>
                </View>
              ))}
            </View>
          )}
        </>)}

        <ListCard>
          {[
            session ? <Row key="o" icon={CartIcon} tone={tiles.yellow} label="My orders" href="/orders" /> : null,
            session ? <Row key="a" icon={PinIcon} tone={tiles.peach} label="Delivery addresses" sub="Saved addresses & map pins" href="/addresses" /> : null,
            <Row key="p" icon={CardIcon} tone={tiles.blue} label="Payment methods" sub="Mobile Money & cards via Paystack" />,
            session ? <Row key="n" icon={BellIcon} tone={tiles.lavender} label="Notifications" href="/notifications" badge={data?.unread} /> : null,
            <Row key="h" icon={HelpIcon} tone={tiles.green} label="Help & support" href="/info/help" />,
          ]}
        </ListCard>

        {session && (
          <Pressable accessibilityRole="button" onPress={() => void signOut()} style={{ alignItems: 'center', padding: 14 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.brandOrangeText }}>Log out</Text>
          </Pressable>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

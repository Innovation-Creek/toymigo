import { deleteAccount, getProfile, getPublicSettings, listAddresses, toContacts, updateProfile } from '@toymigo/api';
import Constants from 'expo-constants';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { ChevronIcon } from '@/components/icons';
import { ErrorText, ListCard, Screen, ScreenHeader, SectionLabel } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { useCart } from '@/lib/cart';
import { signOut } from '@/lib/push';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

function Row({ label, value, sub, href, onPress }: { label: string; value?: string; sub?: string; href?: Href; onPress?: () => void }) {
  const press = onPress ?? (href ? () => router.push(href) : undefined);
  return (
    <Pressable onPress={press} disabled={!press} accessibilityRole={press ? 'link' : 'text'} accessibilityLabel={[label, value, sub].filter(Boolean).join(', ')}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 52 }}>
      <View style={{ flex: 1, paddingVertical: sub ? 8 : 0 }}>
        <Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.ink }}>{label}</Text>
        {sub && <Text style={ui.small}>{sub}</Text>}
      </View>
      {value && <Text style={ui.small}>{value}</Text>}
      {press && <ChevronIcon color={colors.inkSubtle} size={16} />}
    </Pressable>
  );
}

function Toggle({ label, sub, value, onChange, disabled }: { label: string; sub: string; value: boolean; onChange?: (v: boolean) => void; disabled?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingVertical: 8 }}>
      <View style={{ flex: 1 }}><Text style={{ fontFamily: fonts.medium, fontSize: 15, color: colors.ink }}>{label}</Text><Text style={ui.small}>{sub}</Text></View>
      <Switch accessibilityLabel={label} value={value} onValueChange={onChange} disabled={disabled}
        trackColor={{ true: colors.brandBlue, false: '#E3D8C3' }} thumbColor="#FFFFFF" ios_backgroundColor="#E3D8C3" />
    </View>
  );
}

export default function Settings() {
  const { data, error, reload } = useData(async () => {
    const [profile, addresses, settings] = await Promise.all([getProfile(supabase), listAddresses(supabase), getPublicSettings(supabase)]);
    return { profile, addresses: addresses.length, whatsappUrl: toContacts(settings).whatsappUrl };
  });
  const [saveError, setSaveError] = useState<string | null>(null);
  const whatsappUrl = data?.whatsappUrl ?? null;
  const confirmDelete = () => Alert.alert(
    'Delete your account?',
    'Your profile, addresses, wishlist and reviews are deleted now. Past orders are kept for our tax records. This cannot be undone.',
    [
      { text: 'Keep my account', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: () => {
          deleteAccount(supabase)
            .then(async () => {
              useCart.getState().clear();
              await supabase.auth.signOut();
              router.replace('/(tabs)/profile');
            })
            .catch((e: unknown) => Alert.alert('Account not deleted', e instanceof Error ? e.message : 'Please try again.'));
        },
      },
    ],
  );
  const setOffers = async (v: boolean) => {
    setSaveError(null);
    try { await updateProfile(supabase, { marketingOptIn: v }); reload(); } catch { setSaveError('Could not save. Please try again.'); }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 10, paddingBottom: 48 }]}>
        <ScreenHeader title="Settings" backLabel="Back to profile" />
        {(error ?? saveError) && <ErrorText>{error ?? saveError}</ErrorText>}

        <SectionLabel>Account</SectionLabel>
        <ListCard>{[
          <Row key="d" label="Personal details" value="Name, email" href="/edit-profile" />,
          <Row key="p" label="Phone number" value={data?.profile?.phone ?? 'Not added'} href="/edit-profile" />,
          <Row key="a" label="Delivery addresses" value={data ? `${data.addresses} saved` : undefined} href="/addresses" />,
          <Row key="m" label="Payment methods" value="via Paystack" />,
        ]}</ListCard>

        <SectionLabel>Notifications</SectionLabel>
        <ListCard>{[
          // Order updates are part of the service, so they stay on; SMS waits for an SMS provider.
          <Toggle key="o" label="Order & delivery updates" sub="Payment, packing and courier alerts. Always on." value disabled />,
          <Toggle key="s" label="SMS updates" sub="Delivery alerts by text. Coming soon." value={false} disabled />,
          <Toggle key="n" label="New arrivals & offers" sub="Occasional deals on ride-ons" value={!!data?.profile?.marketing_opt_in} onChange={(v) => void setOffers(v)} disabled={!data} />,
        ]}</ListCard>

        <SectionLabel>App</SectionLabel>
        <ListCard>{[
          <Row key="l" label="Language" value="English" />,
          <Row key="c" label="Currency" value="Ghana cedi (GH₵)" />,
        ]}</ListCard>

        <SectionLabel>Privacy & support</SectionLabel>
        <ListCard>{[
          <Row key="s" label="Data shared with partners" sub="Paystack · Yango, Speedaf, EMS Ghana Post" href="/info/privacy" />,
          <Row key="a" label="Ask ToyMigo" sub="Our shopping assistant answers straight away" href="/assistant" />,
          <Row key="h" label="Help centre & contact us" href="/info/help" />,
          ...(whatsappUrl ? [<Row key="w" label="Chat with us on WhatsApp" onPress={() => void Linking.openURL(whatsappUrl)} />] : []),
          <Row key="r" label="Returns & refunds" href="/info/returns" />,
          <Row key="t" label="Terms of use" href="/info/terms" />,
          <Row key="p" label="Privacy policy" href="/info/privacy" />,
        ]}</ListCard>

        <Pressable accessibilityRole="button" onPress={() => { void signOut(); router.replace('/(tabs)/profile'); }} style={{ alignItems: 'center', padding: 14 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.brandOrangeText }}>Log out</Text>
        </Pressable>
        {data && (
          <Pressable accessibilityRole="button" accessibilityHint="Asks you to confirm first" onPress={confirmDelete} style={{ alignItems: 'center', padding: 14 }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.inkMuted }}>Delete my account</Text>
          </Pressable>
        )}
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Text style={ui.small}>ToyMigo is owned and operated by</Text>
          <Text style={[ui.small, { fontFamily: fonts.semibold, color: colors.inkMuted }]}>Direct Source Africa Limited</Text>
          <Text accessibilityRole="link" onPress={() => void Linking.openURL('https://www.directsourceafrica.com')} style={[ui.small, { color: colors.brandBlue }]}>www.directsourceafrica.com</Text>
          <Text style={ui.small}>Version {Constants.expoConfig?.version ?? '—'}</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}

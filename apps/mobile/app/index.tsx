import { Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Image, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui';
import { usePrefs } from '@/lib/cart';
import { colors, fonts } from '@/lib/theme';
import logo from '../assets/logo.png';

/** First launch: the yellow splash from the design, then onboarding. Returning visitors go straight to Home. */
export default function Index() {
  const onboarded = usePrefs((s) => s.onboarded);
  const [hydrated, setHydrated] = useState(usePrefs.persist.hasHydrated());
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  useEffect(() => usePrefs.persist.onFinishHydration(() => setHydrated(true)), []);
  if (!hydrated) return null;
  if (onboarded) return <Redirect href="/(tabs)" />;
  const ring = width * 1.05;

  return (
    <View style={{ flex: 1, backgroundColor: colors.accent, alignItems: 'center', paddingTop: insets.top, paddingBottom: insets.bottom + 16, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', top: '22%', width: ring, height: ring, borderRadius: ring / 2, backgroundColor: '#FFE27A' }} />
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 18 }}>
        <View style={{ width: 140, height: 140, borderRadius: 36, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', shadowColor: '#785F32', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 6 }}>
          <Image source={logo} accessibilityIgnoresInvertColors style={{ width: 124, height: 124, borderRadius: 30 }} />
        </View>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.displayBold, fontSize: 44, letterSpacing: -0.5 }}><Text style={{ color: colors.brandBlue }}>Toy</Text><Text style={{ color: colors.brandOrange }}>Migo</Text></Text>
        <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.ink }}>Your Little One’s Playtime Friend</Text>
      </View>
      <View style={{ alignSelf: 'stretch', paddingHorizontal: 20, gap: 14 }}>
        <PrimaryButton label="Get started" variant="blue" arrow onPress={() => router.replace('/onboarding')} />
        <Text style={{ fontFamily: fonts.body, fontSize: 12, color: colors.inkMuted, textAlign: 'center' }}>ToyMigo by <Text style={{ fontFamily: fonts.semibold }}>Direct Source Africa Limited</Text></Text>
      </View>
    </View>
  );
}

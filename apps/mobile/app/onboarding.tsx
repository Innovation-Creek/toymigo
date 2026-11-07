import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { PrimaryButton } from '@/components/ui';
import { usePrefs } from '@/lib/cart';
import logo from '../assets/logo.png';
import { colors, fonts, ui } from '@/lib/theme';

const STEPS = [
  { title: ['Ride-ons kids ', 'love'], body: 'Buggies, quads, jeeps and sports cars with music, lights and a parent remote for safe driving.', tint: colors.tintBlue },
  { title: ['Pay with ', 'MoMo', ' or card'], body: 'Checkout is secured by Paystack. Approve Mobile Money right on your phone, or pay with Visa or Mastercard.', tint: colors.tintYellow },
  { title: ['Delivered to ', 'your door'], body: 'In Accra, Yango brings it to your door and you can follow the courier live. Elsewhere in Ghana, we ship with Speedaf or EMS Ghana Post.', tint: colors.tintPeach },
] as const;

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const finish = usePrefs((s) => s.finishOnboarding);
  const done = () => { finish(); router.replace('/(tabs)'); };
  const s = STEPS[step as 0 | 1 | 2];
  return (
    <SafeAreaView style={[ui.screen, ui.pad, { gap: 22 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
        <Text style={{ fontFamily: fonts.displayBold, fontSize: 22 }}><Text style={{ color: colors.brandBlue }}>Toy</Text><Text style={{ color: colors.brandOrange }}>Migo</Text></Text>
        <Pressable accessibilityRole="button" onPress={done} style={{ padding: 12 }}><Text style={[ui.body, { fontFamily: fonts.semibold, color: colors.inkMuted }]}>Skip</Text></Pressable>
      </View>
      <View style={{ height: 360, borderRadius: 32, backgroundColor: s.tint, alignItems: 'center', justifyContent: 'center' }}>
        <Image source={logo} accessibilityIgnoresInvertColors style={{ width: 180, height: 180, borderRadius: 44 }} />
      </View>
      <View accessibilityLabel={`Step ${step + 1} of 3`} style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((_, i) => <View key={i} style={{ width: i === step ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.brandBlue : colors.borderStrong }} />)}
      </View>
      <Text style={ui.h1} accessibilityRole="header">
        {s.title.map((t, i) => <Text key={i} style={i === 1 ? { color: colors.brandOrange } : undefined}>{t}</Text>)}
      </Text>
      <Text style={[ui.body, { fontSize: 16, lineHeight: 24, color: colors.inkMuted }]}>{s.body}</Text>
      <View style={{ marginTop: 'auto', marginBottom: 16 }}>
        <PrimaryButton label={step < 2 ? 'Next' : 'Get started'} onPress={() => (step < 2 ? setStep(step + 1) : done())} />
      </View>
    </SafeAreaView>
  );
}

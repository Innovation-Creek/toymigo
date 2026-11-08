import { listProducts } from '@toymigo/api';
import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import { BackIcon, CheckIcon, LockIcon, MusicIcon, PinIcon, TruckIcon } from '@/components/icons';
import { CircleButton, PrimaryButton, productImage } from '@/components/ui';
import { usePrefs } from '@/lib/cart';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, shadow, ui } from '@/lib/theme';

const Pill = ({ children, style }: { children: ReactNode; style: object }) => (
  <View style={[shadow, { position: 'absolute', flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.surface, borderRadius: 18, paddingHorizontal: 12, height: 34 }, style]}>{children}</View>
);
const pillText = { fontFamily: fonts.semibold, fontSize: 12, color: colors.ink } as const;

function RideArt() {
  // The featured ride-on from the catalogue, so the picture always matches what's on sale.
  const { data } = useData(() => listProducts(supabase, { limit: 1 }));
  const img = data?.[0]?.image;
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 230, height: 230, borderRadius: 115, backgroundColor: '#D6E4F7' }} />
      {img && <Image source={productImage(img.path)} accessibilityLabel={img.alt} resizeMode="contain" style={{ width: '88%', height: 220 }} />}
      <Pill style={{ top: 18, left: 16 }}><LockIcon color={colors.brandBlue} size={14} /><Text style={pillText}>Parent remote</Text></Pill>
      <Pill style={{ bottom: 18, right: 16 }}><MusicIcon color={colors.brandOrange} size={14} /><Text style={pillText}>Music &amp; lights</Text></Pill>
    </View>
  );
}

function PayArt() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: 270, height: 270, borderRadius: 135, backgroundColor: '#FFE9A8' }} />
      <View style={{ width: 186, height: 300, borderRadius: 30, backgroundColor: '#2B2620', padding: 8 }}>
        <View style={{ flex: 1, borderRadius: 23, backgroundColor: colors.cream, padding: 12, gap: 8 }}>
          <Text style={{ fontFamily: fonts.display, fontSize: 14, color: colors.brandBlue }}>Pay with</Text>
          {[['Mobile Money', '#FFF1C2', colors.accent], ['Card', '#E3ECF9', colors.border]].map(([label, chip, border]) => (
            <View key={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 44, borderRadius: 12, borderWidth: 1.5, borderColor: border, backgroundColor: colors.surface, paddingHorizontal: 10 }}>
              <View style={{ width: 20, height: 20, borderRadius: 6, backgroundColor: chip }} /><Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.ink }}>{label}</Text>
            </View>
          ))}
          <View style={{ marginTop: 'auto', height: 36, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontFamily: fonts.semibold, fontSize: 11, color: colors.ink }}>Pay securely</Text></View>
          <Text style={{ fontFamily: fonts.body, fontSize: 9, color: colors.inkSubtle, textAlign: 'center' }}>Secured by Paystack</Text>
        </View>
      </View>
      <View style={{ position: 'absolute', top: 38, right: 46, width: 52, height: 52, borderRadius: 26, backgroundColor: colors.success, borderWidth: 4, borderColor: '#FFF4D6', alignItems: 'center', justifyContent: 'center' }}>
        <CheckIcon color="#FFFFFF" size={24} strokeWidth={3} />
      </View>
    </View>
  );
}

function MapArt() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: '82%', aspectRatio: 1.05, borderRadius: 22, backgroundColor: '#F6E1D3', overflow: 'hidden' }}>
        <Svg width="100%" height="100%" viewBox="0 0 220 210">
          {[60, 150].map((y) => <Path key={y} d={`M0 ${y}H220`} stroke="#FFFFFF" strokeWidth={10} />)}
          {[60, 150].map((x) => <Path key={x} d={`M${x} 0V210`} stroke="#FFFFFF" strokeWidth={10} />)}
          <Path d="M38 170V148H150V60H182" stroke={colors.brandBlue} strokeWidth={4} strokeDasharray="2 8" strokeLinecap="round" fill="none" />
          <Circle cx={38} cy={172} r={8} fill={colors.surface} stroke={colors.brandBlue} strokeWidth={4} />
        </Svg>
        <View style={{ position: 'absolute', left: '42%', top: '54%', width: 54, height: 54, borderRadius: 27, backgroundColor: colors.accent, borderWidth: 4, borderColor: colors.surface, alignItems: 'center', justifyContent: 'center' }}><TruckIcon color={colors.ink} size={24} /></View>
        <View style={{ position: 'absolute', right: '12%', top: '14%' }}><PinIcon color={colors.brandOrange} size={30} /></View>
      </View>
      <Pill style={{ top: 14, left: 16 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: colors.success }} /><Text style={pillText}>Live tracking</Text></Pill>
      <Pill style={{ bottom: 14, right: 16 }}><Text style={pillText}>Door to door in Accra</Text></Pill>
    </View>
  );
}

const STEPS = [
  { title: ['Ride-ons kids ', 'love'], body: 'Buggies, quads, jeeps and sports cars with music, lights and a parent remote for safe driving.', tint: colors.tintBlue, Art: RideArt },
  { title: ['Pay with ', 'MoMo', ' or card'], body: 'Checkout is secured by Paystack. Approve Mobile Money right on your phone, or pay with Visa or Mastercard.', tint: colors.tintYellow, Art: PayArt },
  { title: ['Delivered to ', 'your door'], body: 'In Accra, Yango brings it to your door and you can follow the courier live. Elsewhere in Ghana, we ship with Speedaf or EMS Ghana Post.', tint: colors.tintPeach, Art: MapArt },
] as const;

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const finish = usePrefs((s) => s.finishOnboarding);
  const done = () => { finish(); router.replace('/(tabs)'); };
  const s = STEPS[step as 0 | 1 | 2];
  const last = step === STEPS.length - 1;
  return (
    <SafeAreaView style={[ui.screen, ui.pad, { gap: 22 }]}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8, minHeight: 48 }}>
        {step === 0
          ? <Text style={{ fontFamily: fonts.displayBold, fontSize: 22 }}><Text style={{ color: colors.brandBlue }}>Toy</Text><Text style={{ color: colors.brandOrange }}>Migo</Text></Text>
          : <CircleButton label="Previous" onPress={() => setStep(step - 1)}><BackIcon color={colors.ink} size={20} /></CircleButton>}
        <Pressable accessibilityRole="button" onPress={done} hitSlop={10} style={{ padding: 8 }}><Text style={[ui.body, { fontFamily: fonts.semibold, color: colors.inkMuted }]}>Skip</Text></Pressable>
      </View>
      <View style={{ height: 360, borderRadius: 32, backgroundColor: s.tint, overflow: 'hidden' }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <s.Art />
      </View>
      <View accessibilityLabel={`Step ${step + 1} of 3`} style={{ flexDirection: 'row', gap: 6 }}>
        {STEPS.map((x, i) => <View key={x.body} style={{ width: i === step ? 24 : 8, height: 8, borderRadius: 4, backgroundColor: i === step ? colors.brandBlue : colors.borderStrong }} />)}
      </View>
      <Text style={ui.h1} accessibilityRole="header">
        {s.title.map((t, i) => <Text key={t} style={i === 1 ? { color: colors.brandOrange } : undefined}>{t}</Text>)}
      </Text>
      <Text style={[ui.body, { fontSize: 16, lineHeight: 24, color: colors.inkMuted }]}>{s.body}</Text>
      <View style={{ marginTop: 'auto', marginBottom: 16 }}>
        <PrimaryButton label={last ? 'Get started' : 'Next'} arrow variant={last ? 'blue' : 'accent'} onPress={() => (last ? done() : setStep(step + 1))} />
      </View>
    </SafeAreaView>
  );
}

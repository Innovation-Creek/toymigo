import { listCategories, listFacets } from '@toymigo/api';
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CheckIcon, CloseIcon } from '@/components/icons';
import { Checkbox, Chip, CircleButton, ErrorText, Loading, PrimaryButton, colourHex } from '@/components/ui';
import { useFilters } from '@/lib/filters';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <View style={{ gap: 10 }}><Text accessibilityRole="header" style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{title}</Text>{children}</View>
);

/** Big two-state tile used for seats and battery (yellow when on). */
function Option({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="checkbox" accessibilityState={{ checked: on }}
      style={{ flex: 1, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface, borderWidth: on ? 0 : 1, borderColor: colors.border }}>
      <Text style={{ fontFamily: on ? fonts.semibold : fonts.body, fontSize: 15, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

export default function Filters() {
  // from=category: the category comes from that screen, so "Type of ride" is hidden. then=search: open results after.
  const { from, then } = useLocalSearchParams<{ from?: string; then?: string }>();
  const f = useFilters();
  const insets = useSafeAreaInsets();
  const data = useData(async () => {
    const [facets, categories] = await Promise.all([listFacets(supabase), listCategories(supabase)]);
    return { facets, categories };
  });
  const show = () => { router.back(); if (then === 'search') router.navigate('/search'); };

  return (
    <View style={[ui.screen, { backgroundColor: '#FBF6EC' }]}>
      <View style={{ alignItems: 'center', paddingTop: 10 }}><View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: colors.borderStrong }} /></View>
      <View style={[ui.pad, { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 12, paddingBottom: 8 }]}>
        <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 24, color: colors.brandBlue }}>Filters</Text>
        <CircleButton label="Close filters" onPress={() => router.back()}><CloseIcon color={colors.ink} size={20} /></CircleButton>
      </View>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 20, paddingBottom: 140 }]} keyboardShouldPersistTaps="handled">
        {data.error && <ErrorText>{data.error}</ErrorText>}
        {!data.data ? <Loading /> : (<>
          {from !== 'category' && (
            <Section title="Type of ride">
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
                {data.data.categories.map((c) => <Chip key={c.slug} label={c.name} selected={f.category === c.slug} onPress={() => f.set({ category: f.category === c.slug ? undefined : c.slug })} />)}
              </View>
            </Section>
          )}
          <View style={{ flexDirection: 'row', gap: 16 }}>
            <View style={{ flex: 1 }}>
              <Section title="Seats">
                <View style={{ flexDirection: 'row', gap: 8 }}>{data.data.facets.seats.map((n) => <Option key={n} label={String(n)} on={f.seats.includes(n)} onPress={() => f.toggle('seats', n)} />)}</View>
              </Section>
            </View>
            <View style={{ flex: 1 }}>
              <Section title="Battery">
                <View style={{ flexDirection: 'row', gap: 8 }}>{data.data.facets.batteryVoltages.map((v) => <Option key={v} label={`${v}V`} on={f.batteryVoltages.includes(v)} onPress={() => f.toggle('batteryVoltages', v)} />)}</View>
              </Section>
            </View>
          </View>
          <Section title="Features">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', rowGap: 14 }}>
              {data.data.facets.features.map((feat) => (
                <View key={feat} style={{ width: '50%', paddingRight: 8 }}>
                  <Checkbox checked={f.features.includes(feat)} onChange={() => f.toggle('features', feat)}><Text style={[ui.body, { fontSize: 14 }]}>{feat}</Text></Checkbox>
                </View>
              ))}
            </View>
          </Section>
          <Section title="Colour">
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
              {data.data.facets.colours.map((c) => {
                const on = f.colours.includes(c);
                return (
                  <Pressable key={c} onPress={() => f.toggle('colours', c)} accessibilityRole="checkbox" accessibilityLabel={c} accessibilityState={{ checked: on }}
                    style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: colourHex(c), borderWidth: on ? 3 : 1, borderColor: on ? colors.brandBlue : colors.border, alignItems: 'center', justifyContent: 'center' }}>
                    {on && <CheckIcon color={c.toLowerCase() === 'white' || c.toLowerCase() === 'yellow' ? colors.ink : '#FFFFFF'} size={16} strokeWidth={3} />}
                  </Pressable>
                );
              })}
            </View>
          </Section>
          <Section title="Price (GH₵)">
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10 }}>
              <View style={{ flex: 1 }}><Text style={ui.small}>Min</Text>
                <TextInput value={f.minCedis} onChangeText={(t) => f.set({ minCedis: t })} placeholder="0" placeholderTextColor={colors.inkSubtle} keyboardType="decimal-pad" accessibilityLabel="Minimum price in cedis" style={ui.input} /></View>
              <Text style={[ui.muted, { paddingBottom: 16 }]}>–</Text>
              <View style={{ flex: 1 }}><Text style={ui.small}>Max</Text>
                <TextInput value={f.maxCedis} onChangeText={(t) => f.set({ maxCedis: t })} placeholder="Any" placeholderTextColor={colors.inkSubtle} keyboardType="decimal-pad" accessibilityLabel="Maximum price in cedis" style={ui.input} /></View>
            </View>
          </Section>
        </>)}
      </ScrollView>
      <View style={[ui.pad, { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 12, paddingTop: 14, paddingBottom: insets.bottom + 14, backgroundColor: colors.surface, borderTopLeftRadius: 24, borderTopRightRadius: 24 }]}>
        <View style={{ width: 110 }}><PrimaryButton label="Reset" variant="outline" onPress={() => f.reset()} /></View>
        <View style={{ flex: 1 }}><PrimaryButton label="Show results" onPress={show} /></View>
      </View>
    </View>
  );
}

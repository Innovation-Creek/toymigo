import { listCategories, listProducts } from '@toymigo/api';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ChevronDownIcon, FilterIcon, SearchIcon } from '@/components/icons';
import { Chip, CircleButton, ErrorText, Loading, ProductRow, ScreenHeader } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { activeFilterCount, SORTS, toProductFilters, useFilters } from '@/lib/filters';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Search() {
  const params = useLocalSearchParams<{ category?: string }>();
  const filters = useFilters();
  const add = useCart((s) => s.add);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => { if (params.category) filters.set({ category: params.category }); }, [params.category]);
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t); }, [q]);

  const cats = useData(() => listCategories(supabase));
  const apiFilters = toProductFilters(filters, term ? { query: term } : {});
  const results = useData(() => listProducts(supabase, apiFilters), [JSON.stringify(apiFilters)]);
  const count = activeFilterCount(filters);
  const sortLabel = SORTS.find((s) => s.value === filters.sort)?.label ?? 'Popular';
  const nextSort = () => filters.set({ sort: SORTS[(SORTS.findIndex((s) => s.value === filters.sort) + 1) % SORTS.length]?.value ?? 'popular' });

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120, paddingTop: 8 }]} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="Search" onBack={() => router.navigate('/(tabs)')} backLabel="Back to home" />
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.accent, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
            <SearchIcon color={colors.inkSubtle} size={18} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search ride-ons…" placeholderTextColor={colors.inkSubtle} accessibilityLabel="Search ride-ons"
              returnKeyType="search" autoCorrect={false} style={[ui.body, { flex: 1, height: '100%' }]} />
          </View>
          <CircleButton label="Filters" tone="blue" size={50} badge={count || undefined} onPress={() => router.push('/filters')}><FilterIcon color="#FFFFFF" size={20} /></CircleButton>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {[{ slug: undefined, name: 'All' }, ...(cats.data ?? [])].map((c) => (
            <Chip key={c.slug ?? 'all'} label={c.name} selected={c.slug === filters.category} onPress={() => filters.set({ category: c.slug })} />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={[ui.muted, { color: colors.inkSubtle }]} accessibilityLiveRegion="polite">{results.data ? `${results.data.length} result${results.data.length === 1 ? '' : 's'}` : ' '}</Text>
          <Pressable onPress={nextSort} accessibilityRole="button" accessibilityLabel={`Sort: ${sortLabel}. Tap to change.`} hitSlop={10} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}>{sortLabel}</Text><ChevronDownIcon color={colors.ink} size={16} />
          </Pressable>
        </View>
        {results.error && <ErrorText>{results.error}</ErrorText>}
        {results.loading && !results.data ? <Loading /> : results.data?.length === 0 ? (
          <Text style={ui.muted}>No ride-ons match. Try fewer filters or another search.</Text>
        ) : (
          <View style={{ gap: 12 }}>
            {results.data?.map((p, i) => {
              const variantId = p.variantId;
              return <ProductRow key={p.id} product={p} index={i} onAdd={variantId ? () => add(variantId) : undefined} />;
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

import { listCategories, listProducts } from '@toymigo/api';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorText, Grid, Loading, ProductTile } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Search() {
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<string | undefined>(params.category);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  useEffect(() => { setCategory(params.category); }, [params.category]);
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t); }, [q]);

  const cats = useData(() => listCategories(supabase));
  const results = useData(() => listProducts(supabase, { ...(category ? { categorySlug: category } : {}), ...(term ? { query: term } : {}) }), [category, term]);

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120, paddingTop: 8 }]} keyboardShouldPersistTaps="handled">
        <Text accessibilityRole="header" style={ui.h1}>Search &amp; Browse</Text>
        <TextInput value={q} onChangeText={setQ} placeholder="Name or model, e.g. OYT-988B" placeholderTextColor={colors.inkSubtle} accessibilityLabel="Search ride-ons" returnKeyType="search" style={[ui.input, { borderRadius: 25 }]} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {[{ slug: undefined, name: 'All' }, ...(cats.data ?? [])].map((c) => {
            const on = c.slug === category;
            return (
              <Pressable key={c.slug ?? 'all'} onPress={() => setCategory(c.slug)} accessibilityRole="button" accessibilityState={{ selected: on }}
                style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, justifyContent: 'center', backgroundColor: on ? colors.accent : colors.surface }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 14 }}>{c.name}</Text>
              </Pressable>
            );
          })}
        </ScrollView>
        {results.error && <ErrorText>{results.error}</ErrorText>}
        {results.loading && !results.data ? <Loading /> : (
          <View style={{ gap: 8 }}>
            <Text style={ui.small}>{results.data?.length ?? 0} ride-ons</Text>
            <Grid items={results.data ?? []} render={(p, i) => <ProductTile product={p} index={i} />} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

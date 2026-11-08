import { listCategories, listProducts } from '@toymigo/api';
import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FilterIcon } from '@/components/icons';
import { Chip, CircleButton, ErrorText, Grid, Loading, ProductTile, ScreenHeader } from '@/components/ui';
import { activeFilterCount, SORTS, toProductFilters, useFilters } from '@/lib/filters';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { ui } from '@/lib/theme';
import { useWishlist } from '@/lib/wishlist';

export default function Category() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const filters = useFilters();
  const wishlist = useWishlist();
  const category = useData(async () => (await listCategories(supabase)).find((c) => c.slug === slug) ?? null, [slug]);
  // The route decides the category; the other filters come from the shared Filters sheet.
  const apiFilters = toProductFilters(filters, { categorySlug: slug });
  const products = useData(() => listProducts(supabase, apiFilters), [JSON.stringify(apiFilters)]);
  const count = products.data?.length ?? category.data?.productCount ?? 0;

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 120, paddingTop: 8 }]}>
        <ScreenHeader title={category.data?.name ?? ' '} subtitle={`${count} model${count === 1 ? '' : 's'}`} backLabel="Back to home"
          onBack={() => router.navigate('/(tabs)')}
          right={<CircleButton label="Filters" tone="blue" badge={activeFilterCount(filters) || undefined} onPress={() => router.push({ pathname: '/filters', params: { from: 'category' } })}><FilterIcon color="#FFFFFF" size={20} /></CircleButton>} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {SORTS.map((s) => <Chip key={s.value} label={s.label} selected={filters.sort === s.value} onPress={() => filters.set({ sort: s.value })} />)}
        </View>
        {(products.error ?? category.error) && <ErrorText>{products.error ?? category.error}</ErrorText>}
        {products.loading && !products.data ? <Loading /> : products.data?.length === 0 ? (
          <Text style={ui.muted}>No ride-ons here match your filters.</Text>
        ) : (
          <Grid items={products.data ?? []} render={(p, i) => (
            <ProductTile product={p} index={i} subtitle={[p.model, p.highlight?.toLowerCase()].filter(Boolean).join(' · ')}
              saved={wishlist.has(p.id)} onToggleSave={() => void wishlist.toggle(p.id)} />
          )} />
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

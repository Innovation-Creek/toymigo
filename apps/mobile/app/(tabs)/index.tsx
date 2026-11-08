import { getHome, listCategories, listCollection } from '@toymigo/api';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BellIcon, SearchIcon } from '@/components/icons';
import { ErrorText, Grid, Loading, ProductTile } from '@/components/ui';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';
import logo from '../../assets/logo.png';

export default function Home() {
  const { data, error } = useData(async () => {
    const [home, categories] = await Promise.all([getHome(supabase), listCategories(supabase)]);
    const rail = home.sections.find((s) => s.kind === 'product_rail');
    const slug = (rail?.config as { collectionSlug?: string } | null)?.collectionSlug;
    return { home, categories, railTitle: rail?.title ?? 'Best Sellers', products: slug ? await listCollection(supabase, slug) : [] };
  });
  const total = data?.categories.reduce((n, c) => n + c.productCount, 0) ?? 0;

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingBottom: 120 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={logo} style={{ width: 48, height: 48, borderRadius: 14 }} accessibilityIgnoresInvertColors />
            <Text style={{ fontFamily: fonts.displayBold, fontSize: 26 }}><Text style={{ color: colors.brandBlue }}>Toy</Text><Text style={{ color: colors.brandOrange }}>Migo</Text></Text>
          </View>
          <Pressable onPress={() => router.push("/notifications")} accessibilityRole="button" accessibilityLabel="Notifications" style={([ui.card, { width: 44, height: 44, borderRadius: 22, padding: 0, alignItems: 'center', justifyContent: 'center' }])}><BellIcon color={colors.ink} size={20} /></Pressable>
        </View>
        {data?.home.announcement && <Text style={[ui.small, { backgroundColor: colors.brandBlue, color: '#fff', padding: 10, borderRadius: 14, textAlign: 'center' }]}>{data.home.announcement.message}</Text>}
        <Text accessibilityRole="header" style={ui.h1}>Ride-On{'\n'}<Text style={{ color: colors.brandOrange }}>Toys for Kids</Text></Text>
        <Pressable onPress={() => router.navigate('/search')} accessibilityRole="search" accessibilityLabel="Search ride-ons"
          style={[ui.card, { height: 50, borderRadius: 25, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 0, paddingHorizontal: 18 }]}>
          <SearchIcon color={colors.inkSubtle} size={18} /><TextInput editable={false} pointerEvents="none" placeholder="Search ride-ons…" placeholderTextColor={colors.inkSubtle} style={ui.body} />
        </Pressable>
        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data && (<>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={() => router.push("/search")} style={{ flex: 1, height: 92, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 12 }}>All Rides</Text><Text style={ui.small}>{total}</Text></Pressable>
            {data.categories.slice(0, 3).map((c) => (
              <Pressable key={c.id} onPress={() => router.push({ pathname: '/search', params: { category: c.slug } })} style={{ flex: 1, height: 92, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', padding: 4 }}>
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12, textAlign: 'center' }}>{c.name}</Text><Text style={ui.small}>{c.productCount}</Text>
                </Pressable>
            ))}
          </View>
          <Text accessibilityRole="header" style={ui.h2}>{data.railTitle}</Text>
          <Grid items={data.products} render={(p, i) => <ProductTile product={p} index={i} />} />
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}

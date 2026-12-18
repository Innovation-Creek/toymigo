import { getHome, getProfile, listBanners, listCategories, listCollection, listNotifications, listProducts, CHILD_AGE_GROUPS, type ChildAgeGroup } from '@toymigo/api';
import { router } from 'expo-router';
import type { ComponentType } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { HeroBanners } from '@/components/hero-banners';
import { AllIcon, BellIcon, FilterIcon, OffRoadIcon, QuadIcon, SearchIcon, SportsCarIcon, UserIcon } from '@/components/icons';
import { CircleButton, ErrorText, Grid, Loading, ProductTile, initials } from '@/components/ui';
import { useFilters } from '@/lib/filters';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, shadow, ui } from '@/lib/theme';
import { useWishlist } from '@/lib/wishlist';
import logo from '../../assets/logo.png';

// Category tile icons from the design; unknown categories fall back to the "all" grid.
const CATEGORY_ICON: Record<string, [ComponentType<{ color: string; size?: number }>, string]> = {
  'off-road': [OffRoadIcon, colors.brandBlue], 'quads-and-moto': [QuadIcon, colors.brandOrange], 'sports-cars': [SportsCarIcon, '#3F9A7E'],
};

export default function Home() {
  const wishlist = useWishlist();
  const session = wishlist.session;
  const setFilters = useFilters((s) => s.set);
  const { data, error } = useData(async () => {
    const [home, categories] = await Promise.all([getHome(supabase), listCategories(supabase)]);
    const rail = home.sections.find((s) => s.kind === 'product_rail');
    const slug = (rail?.config as { collectionSlug?: string } | null)?.collectionSlug;
    const hero = home.sections.some((s) => s.kind === 'hero_carousel');
    const [products, banners] = await Promise.all([slug ? listCollection(supabase, slug) : [], hero ? listBanners(supabase, 'home_hero').catch((e: unknown) => {
      // Home still works without its carousel.
      console.error('banners failed to load', e instanceof Error ? e.message : e);
      return [];
    }) : []]);
    return { home, categories, railTitle: rail?.title ?? 'Best Sellers', products, banners };
  });
  const me = useData(async () => {
    if (!session) return null;
    const [profile, notes] = await Promise.all([getProfile(supabase), listNotifications(supabase)]);
    const ageGroups = (profile?.child_age_groups ?? []).filter((g): g is ChildAgeGroup => (CHILD_AGE_GROUPS as readonly string[]).includes(g));
    // Suggestions are a bonus: the home screen still loads without them.
    const forKids = ageGroups.length
      ? await listProducts(supabase, { ageGroups, limit: 4 }).catch((e: unknown) => { console.warn('suggestions failed', e instanceof Error ? e.message : e); return []; })
      : [];
    return { name: profile?.full_name ?? session.user.email ?? null, unread: notes.filter((n) => !n.read_at).length, forKids };
  }, [session?.user.id]);
  const total = data?.categories.reduce((n, c) => n + c.productCount, 0) ?? 0;
  const browseAll = () => { setFilters({ category: undefined }); router.navigate('/search'); };

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 18, paddingBottom: 120, paddingTop: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Image source={logo} style={[{ width: 48, height: 48, borderRadius: 14, backgroundColor: colors.surface }]} accessibilityIgnoresInvertColors />
            <Text accessibilityRole="header" style={{ fontFamily: fonts.displayBold, fontSize: 26, letterSpacing: -0.3 }}><Text style={{ color: colors.brandBlue }}>Toy</Text><Text style={{ color: colors.brandOrange }}>Migo</Text></Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <CircleButton label="Notifications" badge={me.data?.unread} onPress={() => (session ? router.push('/notifications') : router.push('/login'))}><BellIcon color={colors.ink} size={20} /></CircleButton>
            <Pressable onPress={() => router.navigate('/profile')} accessibilityRole="button" accessibilityLabel="Your profile"
              style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#E7DCF5', alignItems: 'center', justifyContent: 'center' }}>
              {me.data?.name ? <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#4A3A6B' }}>{initials(me.data.name)}</Text> : <UserIcon color="#4A3A6B" size={20} />}
            </Pressable>
          </View>
        </View>

        {data?.home.announcement && (
          <Pressable onPress={() => router.push('/info/delivery')} accessibilityRole="link">
            <Text style={[ui.small, { backgroundColor: colors.brandBlue, color: '#fff', padding: 10, borderRadius: 14, textAlign: 'center', overflow: 'hidden' }]}>{data.home.announcement.message}</Text>
          </Pressable>
        )}

        {data && <HeroBanners banners={data.banners} inset={ui.pad.paddingHorizontal} />}

        <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' }}>
          <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 32, lineHeight: 36, color: colors.brandBlue, letterSpacing: -0.3 }}>Ride-On{'\n'}<Text style={{ color: colors.brandOrange }}>Toys for Kids</Text></Text>
          {total > 0 && (
            <View accessibilityLabel={`${total} models`} style={{ minWidth: 44, height: 44, borderRadius: 22, paddingHorizontal: 8, backgroundColor: '#FFE4D6', alignItems: 'center', justifyContent: 'center', marginBottom: 4 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#A8360A' }}>{total}</Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Pressable onPress={browseAll} accessibilityRole="search" accessibilityLabel="Search ride-ons"
            style={[shadow, { flex: 1, height: 50, borderRadius: 25, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 18 }]}>
            <SearchIcon color={colors.inkSubtle} size={18} /><Text style={[ui.body, { color: colors.inkSubtle }]}>Search ride-ons…</Text>
          </Pressable>
          <CircleButton label="Filters" size={50} onPress={() => router.push({ pathname: '/filters', params: { then: 'search' } })}><FilterIcon color={colors.ink} size={20} /></CircleButton>
        </View>

        {error && <ErrorText>{error}</ErrorText>}
        {!data && !error && <Loading />}
        {data && (<>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable onPress={browseAll} accessibilityRole="button" accessibilityLabel={`All rides, ${total}`}
              style={{ flex: 1, height: 92, borderRadius: 18, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <AllIcon color={colors.ink} size={26} />
              <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ink }}>All Rides</Text><Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.inkMuted }}>{total}</Text>
            </Pressable>
            {data.categories.slice(0, 3).map((c) => {
              const [Icon, tint] = CATEGORY_ICON[c.slug] ?? [AllIcon, colors.brandBlue];
              return (
                <Pressable key={c.id} onPress={() => router.push(`/category/${c.slug}`)} accessibilityRole="button" accessibilityLabel={`${c.name}, ${c.productCount}`}
                  style={{ flex: 1, height: 92, borderRadius: 18, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 4 }}>
                  <Icon color={tint} size={26} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12, textAlign: 'center', color: colors.ink }}>{c.name}</Text><Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.inkSubtle }}>{c.productCount}</Text>
                </Pressable>
              );
            })}
          </View>
          {!!me.data?.forKids.length && (<>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>Picked for your little ones</Text>
            <Grid items={me.data.forKids} render={(p, i) => <ProductTile product={p} index={i} saved={wishlist.has(p.id)} onToggleSave={() => void wishlist.toggle(p.id)} />} />
          </>)}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 18, color: colors.ink }}>{data.railTitle}</Text>
            <Pressable onPress={browseAll} accessibilityRole="link" hitSlop={10}><Text style={[ui.muted, { color: colors.inkSubtle }]}>View all</Text></Pressable>
          </View>
          <Grid items={data.products} render={(p, i) => <ProductTile product={p} index={i} saved={wishlist.has(p.id)} onToggleSave={() => void wishlist.toggle(p.id)} />} />
        </>)}
      </ScrollView>
    </SafeAreaView>
  );
}

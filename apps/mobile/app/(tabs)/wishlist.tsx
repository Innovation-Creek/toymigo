import { listProducts, listWishlist } from '@toymigo/api';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorText, Grid, Loading, ProductTile } from '@/components/ui';
import { useData, useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Wishlist() {
  const session = useSession();
  const { data, error, loading } = useData(async () => {
    if (!session) return [];
    const [ids, products] = await Promise.all([listWishlist(supabase), listProducts(supabase, { limit: 200 })]);
    return products.filter((p) => ids.includes(p.id));
  }, [session?.user.id]);
  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120, paddingTop: 8 }]}>
        <Text accessibilityRole="header" style={ui.h1}>Wishlist</Text>
        {session === null && (
          <Pressable onPress={() => router.push("/login")} style={ui.secondary}><Text style={{ fontFamily: fonts.semibold, color: colors.brandBlue }}>Log in to save ride-ons</Text></Pressable>
        )}
        {error && <ErrorText>{error}</ErrorText>}
        {loading && !data ? <Loading /> : session && data?.length === 0 ? <Text style={ui.muted}>Tap the heart on a ride-on to save it here.</Text>
          : <Grid items={data ?? []} render={(p, i) => <ProductTile product={p} index={i} />} />}
      </ScrollView>
    </SafeAreaView>
  );
}

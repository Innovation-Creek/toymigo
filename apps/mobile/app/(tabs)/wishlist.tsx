import { listProducts } from '@toymigo/api';
import { router } from 'expo-router';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartIcon, ShareIcon } from '@/components/icons';
import { ErrorText, Grid, Loading, PrimaryButton, ProductTile } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, shadow, ui } from '@/lib/theme';
import { useWishlist } from '@/lib/wishlist';

export default function Wishlist() {
  const wishlist = useWishlist();
  const add = useCart((s) => s.add);
  const key = wishlist.ids.join();
  const { data, error, loading } = useData(async () => {
    if (!wishlist.ids.length) return [];
    const products = await listProducts(supabase, { limit: 200 });
    return wishlist.ids.flatMap((id) => products.filter((p) => p.id === id));
  }, [key]);
  const inStock = (data ?? []).filter((p) => p.inStock && p.variantId);
  const share = () => void Share.share({ message: `My ToyMigo wishlist:\n${(data ?? []).map((p) => `• ${p.name} (${p.model ?? ''})`).join('\n')}` });

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120, paddingTop: 8 }]}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          <View>
            <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 32, color: colors.brandBlue, letterSpacing: -0.3 }}>Wishlist</Text>
            {!!data?.length && <Text style={[ui.muted, { color: colors.inkSubtle }]}>{data.length} ride{data.length === 1 ? '' : 's'} saved for later</Text>}
          </View>
          {!!data?.length && (
            <Pressable onPress={share} accessibilityRole="button" style={[shadow, { height: 44, paddingHorizontal: 16, borderRadius: 22, backgroundColor: colors.surface, flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }]}>
              <ShareIcon color={colors.ink} size={18} /><Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>Share</Text>
            </Pressable>
          )}
        </View>
        {wishlist.session === null && (
          <View style={{ gap: 12 }}>
            <Text style={ui.muted}>Log in to save ride-ons and find them on any device.</Text>
            <PrimaryButton label="Log in" onPress={() => router.push('/login')} />
          </View>
        )}
        {error && <ErrorText>{error}</ErrorText>}
        {wishlist.session && (loading && !data ? <Loading /> : data?.length === 0 ? (
          <Text style={ui.muted}>Tap the heart on a ride-on to save it here.</Text>
        ) : (<>
          <Grid items={data ?? []} render={(p, i) => {
            const variantId = p.variantId;
            return <ProductTile product={p} index={i} saved onToggleSave={() => void wishlist.toggle(p.id)}
              onAddToCart={variantId && p.inStock ? () => add(variantId) : undefined} />;
          }} />
          {inStock.length > 1 && (
            <PrimaryButton label="Add all to cart" variant="outline" icon={<CartIcon color={colors.brandBlue} size={20} />}
              onPress={() => { inStock.forEach((p) => p.variantId && add(p.variantId)); router.navigate('/cart'); }} />
          )}
        </>))}
      </ScrollView>
    </SafeAreaView>
  );
}

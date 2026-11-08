import { getProduct, listWishlist, setWishlisted } from '@toymigo/api';
import { formatGHS } from '@toymigo/core';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, View } from 'react-native';
import { HeartIcon } from '@/components/icons';
import { ErrorText, Loading, PrimaryButton, productImage } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData, useSession } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export default function Product() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const session = useSession();
  const add = useCart((s) => s.add);
  const { data: p, error } = useData(() => getProduct(supabase, slug), [slug]);
  const saved = useData(async (): Promise<string[]> => (session ? listWishlist(supabase) : []), [session?.user.id]);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  if (error) return <View style={[ui.screen, ui.pad]}><ErrorText>{error}</ErrorText></View>;
  if (!p) return <Loading />;
  const variant = p.variants.find((v) => v.id === variantId) ?? p.variants.find((v) => v.available > 0) ?? p.variants[0];
  if (!variant) return <Text style={ui.muted}>Not available.</Text>;
  const specs = p.specs as Record<string, string | number>;
  const productId = p.id;
  const isSaved = saved.data?.includes(productId) ?? false;

  async function toggleSave() {
    if (!session) return router.push('/login');
    await setWishlisted(supabase, productId, !isSaved);
    saved.reload();
  }

  return (
    <View style={ui.screen}>
      <Stack.Screen options={{ headerRight: () => (
        <Pressable accessibilityRole="button" accessibilityLabel={isSaved ? 'Remove from wishlist' : 'Save to wishlist'} accessibilityState={{ selected: isSaved }} onPress={toggleSave} style={{ padding: 10 }}>
          <HeartIcon color={isSaved ? colors.brandOrange : colors.ink} filled={isSaved} />
        </Pressable>
      ) }} />
      <ScrollView contentContainerStyle={[ui.pad, { gap: 16, paddingBottom: 120 }]}>
        <View style={{ height: 280, borderRadius: 32, backgroundColor: colors.tintBlue, overflow: 'hidden' }}>
          {p.media[0] && <Image source={productImage(p.media[0].path)} accessibilityLabel={p.media[0].alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
        </View>
        <View>
          <Text accessibilityRole="header" style={[ui.h1, { fontSize: 28 }]}>{p.name}</Text>
          {p.model && <Text style={ui.muted}>Model {p.model}{specs.seats === 2 ? ' · Two seats' : ''}</Text>}
        </View>
        <Text style={{ fontFamily: fonts.bold, fontSize: 28 }}>{formatGHS(variant.pricePesewas)}</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {p.features.map((f) => <Text key={f} style={[ui.card, { paddingVertical: 10, fontFamily: fonts.semibold, fontSize: 13 }]}>✓ {f}</Text>)}
        </View>
        {p.variants.length > 1 && (
          <View style={{ gap: 8 }}>
            <Text style={ui.label}>Colour</Text>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {p.variants.map((v) => (
                <Pressable key={v.id} onPress={() => setVariantId(v.id)} accessibilityRole="radio" accessibilityState={{ checked: v.id === variant.id, disabled: v.available === 0 }}
                  style={{ height: 44, paddingHorizontal: 16, borderRadius: 22, justifyContent: 'center', borderWidth: 2, borderColor: v.id === variant.id ? colors.brandBlue : colors.border, backgroundColor: colors.surface }}>
                  <Text style={{ fontFamily: fonts.semibold }}>{v.colour ?? 'Standard'}{v.available === 0 ? ' · sold out' : ''}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        )}
        <View style={[ui.card, { gap: 6 }]}>
          {[['Battery', specs.battery], ['Motors', specs.motors], ['Drive', specs.drive], ['Max rider', p.maxRiderWeightKg ? `${p.maxRiderWeightKg} kg` : null]]
            .filter(([, v]) => v).map(([k, v]) => (
              <View key={String(k)} style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.muted}>{k}</Text><Text style={{ fontFamily: fonts.semibold }}>{String(v)}</Text></View>
            ))}
        </View>
        {p.safetyNotes && <Text style={[ui.muted, { backgroundColor: colors.tintYellow, padding: 14, borderRadius: 16 }]}>Safety: {p.safetyNotes}</Text>}
      </ScrollView>
      <View style={{ position: 'absolute', left: 20, right: 20, bottom: 28, flexDirection: 'row', gap: 10 }}>
        <View style={[ui.card, { flexDirection: 'row', alignItems: 'center', paddingVertical: 0, paddingHorizontal: 4, borderRadius: 28 }]}>
          <Pressable accessibilityRole="button" accessibilityLabel="Fewer" onPress={() => setQty(Math.max(1, qty - 1))} style={{ width: 44, height: 56, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22 }}>−</Text></Pressable>
          <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.semibold, fontSize: 16 }}>{qty}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={() => setQty(Math.min(10, Math.max(1, variant.available), qty + 1))} style={{ width: 44, height: 56, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 22 }}>+</Text></Pressable>
        </View>
        <View style={{ flex: 1 }}>
          <PrimaryButton label={variant.available === 0 ? 'Sold out' : 'Add to Cart'} disabled={variant.available === 0} onPress={() => { add(variant.id, qty); router.navigate('/(tabs)/cart'); }} />
        </View>
      </View>
    </View>
  );
}

import { formatGHS } from '@toymigo/core';
import { router } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { TagIcon } from '@/components/icons';
import { ErrorText, Loading, PrimaryButton, ScreenHeader, Stepper, TINTS, productImage } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useCartLines } from '@/lib/use-cart-lines';
import { colors, fonts, ui } from '@/lib/theme';

export default function Cart() {
  const { lines, error } = useCartLines();
  const { setQuantity, remove, promoCode, setPromo } = useCart();
  const [promo, setPromoText] = useState(promoCode);
  const insets = useSafeAreaInsets();
  const subtotal = (lines ?? []).reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  const items = (lines ?? []).reduce((n, l) => n + l.quantity, 0);
  const goHome = () => router.navigate('/(tabs)');

  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: lines?.length ? 300 : 40, paddingTop: 8 }]} keyboardShouldPersistTaps="handled">
        <ScreenHeader title="My Cart" onBack={goHome} backLabel="Back to home"
          right={!!items && <Text style={[ui.muted, { color: colors.inkSubtle }]}>{items} item{items === 1 ? '' : 's'}</Text>} />
        {error && <ErrorText>{error}</ErrorText>}
        {!lines && !error && <Loading />}
        {lines?.length === 0 && (
          <View style={{ gap: 14, paddingTop: 20 }}>
            <Text style={ui.muted}>Your cart is empty.</Text>
            <PrimaryButton label="Find a ride-on" arrow onPress={goHome} />
          </View>
        )}
        {lines?.map((l, i) => (
          <View key={l.id} style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 10, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <Pressable onPress={() => router.push(`/product/${l.productSlug}`)} accessibilityRole="link" accessibilityLabel={l.productName}
              style={{ width: 80, height: 72, borderRadius: 14, backgroundColor: TINTS[i % 4], overflow: 'hidden' }}>
              {l.image && <Image source={productImage(l.image.path)} resizeMode="contain" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />}
            </Pressable>
            <View style={{ flex: 1, gap: 3 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: colors.ink }}>{l.productName}</Text>
              <Text style={ui.small}>{[l.model, l.colour].filter(Boolean).join(' · ')}</Text>
              <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink }}>{formatGHS(l.pricePesewas)}</Text>
              {l.available < l.quantity && <Text style={[ui.small, { color: colors.brandOrangeText }]}>Only {l.available} available</Text>}
            </View>
            <Stepper label={l.productName} value={l.quantity} max={Math.max(1, Math.min(10, l.available))}
              onChange={(n) => (n < 1 ? remove(l.id) : setQuantity(l.id, n))} />
          </View>
        ))}
        {!!lines?.length && (
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1, height: 50, borderRadius: 25, backgroundColor: colors.surface, borderWidth: 1, borderStyle: 'dashed', borderColor: '#CDBFA6', flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16 }}>
                <TagIcon color={colors.inkSubtle} size={18} />
                <TextInput value={promo} onChangeText={(t) => setPromoText(t.toUpperCase())} autoCapitalize="characters" autoCorrect={false} placeholder="Promo code"
                  placeholderTextColor={colors.inkSubtle} accessibilityLabel="Promo code" returnKeyType="done" onSubmitEditing={() => setPromo(promo.trim())} style={[ui.body, { flex: 1, height: '100%' }]} />
              </View>
              <Pressable onPress={() => setPromo(promo.trim())} accessibilityRole="button" disabled={!promo.trim()}
                style={{ height: 50, paddingHorizontal: 20, borderRadius: 25, backgroundColor: colors.brandBlue, justifyContent: 'center', opacity: promo.trim() ? 1 : 0.5 }}>
                <Text style={{ fontFamily: fonts.semibold, fontSize: 15, color: '#FFFFFF' }}>Apply</Text>
              </Pressable>
            </View>
            {!!promoCode && <Text style={ui.small} accessibilityLiveRegion="polite">{promoCode} will be checked and applied when you pay.</Text>}
          </View>
        )}
      </ScrollView>

      {!!lines?.length && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28,
          paddingHorizontal: 22, paddingTop: 22, paddingBottom: insets.bottom + 16, gap: 10, shadowColor: '#785F32', shadowOpacity: 0.1, shadowRadius: 30, shadowOffset: { width: 0, height: -8 }, elevation: 8 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={[ui.body, { color: colors.inkSubtle }]}>Subtotal</Text><Text style={[ui.body, { fontFamily: fonts.medium }]}>{formatGHS(subtotal)}</Text></View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={[ui.body, { color: colors.inkSubtle }]}>Delivery</Text><Text style={[ui.body, { color: colors.inkSubtle }]}>Quoted at checkout</Text></View>
          <View style={{ height: 1, backgroundColor: '#EFE6D6', marginVertical: 2 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
            <Text style={{ fontFamily: fonts.semibold, fontSize: 17, color: colors.ink }}>Total</Text>
            <Text style={{ fontFamily: fonts.bold, fontSize: 22, color: colors.ink }}>{formatGHS(subtotal)}</Text>
          </View>
          <View style={{ marginTop: 6 }}><PrimaryButton label="Checkout" arrow onPress={() => router.push('/checkout')} /></View>
        </View>
      )}
    </SafeAreaView>
  );
}

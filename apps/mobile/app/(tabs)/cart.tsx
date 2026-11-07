import { formatGHS } from '@toymigo/core';
import { router } from 'expo-router';
import { Image, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorText, Loading, PrimaryButton, productImage } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useCartLines } from '@/lib/use-cart-lines';
import { colors, fonts, ui } from '@/lib/theme';

export default function Cart() {
  const { lines, error } = useCartLines();
  const { setQuantity, remove, promoCode, setPromo } = useCart();
  const subtotal = (lines ?? []).reduce((n, l) => n + l.pricePesewas * l.quantity, 0);
  return (
    <SafeAreaView edges={['top']} style={ui.screen}>
      <ScrollView contentContainerStyle={[ui.pad, { gap: 14, paddingBottom: 120, paddingTop: 8 }]}>
        <Text accessibilityRole="header" style={ui.h1}>My Cart</Text>
        {error && <ErrorText>{error}</ErrorText>}
        {!lines && !error && <Loading />}
        {lines?.length === 0 && <Text style={ui.muted}>Your cart is empty. Find a ride-on on the Home tab.</Text>}
        {lines?.map((l) => (
          <View key={l.id} style={[ui.card, { flexDirection: 'row', gap: 12, alignItems: 'center' }]}>
            <View style={{ width: 84, height: 72, borderRadius: 14, backgroundColor: colors.tintBlue, overflow: 'hidden' }}>
              {l.image && <Image source={productImage(l.image.path)} resizeMode="contain" style={{ width: '100%', height: '100%' }} accessibilityIgnoresInvertColors />}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 15 }}>{l.productName}</Text>
              <Text style={ui.small}>{[l.model, l.colour].filter(Boolean).join(' · ')}</Text>
              <Text style={{ fontFamily: fonts.bold, fontSize: 15, marginTop: 2 }}>{formatGHS(l.pricePesewas)}</Text>
              {l.available < l.quantity && <Text style={[ui.small, { color: colors.brandOrangeText }]}>Only {l.available} available</Text>}
            </View>
            <View style={{ alignItems: 'center', gap: 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: colors.cream, borderRadius: 20 }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`Fewer ${l.productName}`} onPress={() => (l.quantity > 1 ? setQuantity(l.id, l.quantity - 1) : remove(l.id))} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20 }}>−</Text></Pressable>
                <Text style={{ fontFamily: fonts.semibold, minWidth: 16, textAlign: 'center' }}>{l.quantity}</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`More ${l.productName}`} onPress={() => setQuantity(l.id, l.quantity + 1)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}><Text style={{ fontSize: 20 }}>+</Text></Pressable>
              </View>
            </View>
          </View>
        ))}
        {!!lines?.length && (
          <View style={[ui.card, { gap: 10 }]}>
            <Text style={ui.label}>Promo code</Text>
            <TextInput value={promoCode} onChangeText={(t) => setPromo(t.toUpperCase())} autoCapitalize="characters" placeholder="e.g. DEMO10" accessibilityLabel="Promo code" style={ui.input} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.body}>Subtotal</Text><Text style={ui.body}>{formatGHS(subtotal)}</Text></View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}><Text style={ui.body}>Delivery</Text><Text style={ui.muted}>Quoted at checkout</Text></View>
            <PrimaryButton label="Checkout" onPress={() => router.push('/checkout')} />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

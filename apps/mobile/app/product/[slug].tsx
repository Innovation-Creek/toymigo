import { getProduct } from '@toymigo/api';
import { formatGHS } from '@toymigo/core';
import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ComponentType } from 'react';
import { Image, Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackIcon, BatteryIcon, BoltIcon, CartIcon, HeartIcon, MusicIcon, RemoteIcon, SeatIcon, ShieldIcon, ShockIcon, StarIcon } from '@/components/icons';
import { ProductAlert } from '@/components/product-alert';
import { Reviews } from '@/components/reviews';
import { CircleButton, ErrorText, Loading, PrimaryButton, Stepper, colourHex, productImage } from '@/components/ui';
import { useCart } from '@/lib/cart';
import { useData } from '@/lib/hooks';
import { supabase } from '@/lib/supabase';
import { colors, fonts, tiles, ui } from '@/lib/theme';
import { useWishlist } from '@/lib/wishlist';

type Icon = ComponentType<{ color: string; size?: number }>;
// Feature → round icon from the design (remote, music, safety, suspension); anything else gets a star.
const FEATURE_ICON: [RegExp, Icon, readonly [string, string]][] = [
  [/remote/i, RemoteIcon, tiles.blue], [/music|bluetooth|mp3|horn/i, MusicIcon, tiles.peach],
  [/belt|safety/i, ShieldIcon, tiles.green], [/shock|suspension/i, ShockIcon, tiles.yellow], [/led|light/i, BoltIcon, tiles.yellow],
];
const featureIcon = (f: string) => FEATURE_ICON.find(([re]) => re.test(f)) ?? [/./, StarIcon, tiles.lavender] as const;

export default function Product() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const wishlist = useWishlist();
  const add = useCart((s) => s.add);
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { data: p, error } = useData(() => getProduct(supabase, slug), [slug]);
  const [variantId, setVariantId] = useState<string | null>(null);
  const [photo, setPhoto] = useState(0);
  const [qty, setQty] = useState(1);
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)'));

  if (error) return <View style={[ui.screen, ui.pad, { paddingTop: insets.top + 60 }]}><ErrorText>{error}</ErrorText></View>;
  if (!p) return <View style={[ui.screen, { paddingTop: insets.top + 60 }]}><Loading /></View>;
  const variant = p.variants.find((v) => v.id === variantId) ?? p.variants.find((v) => v.available > 0) ?? p.variants[0];
  const specs = p.specs as Record<string, unknown>;
  const seats = typeof specs.seats === 'number' ? specs.seats : null;
  const media = p.media.filter((m) => !m.variantId || m.variantId === variant?.id);
  const strip: [Icon, string, unknown][] = [[BatteryIcon, 'Battery', specs.battery], [BoltIcon, 'Motors', specs.motors], [SeatIcon, 'Drive', specs.drive]];
  const saved = wishlist.has(p.id);

  return (
    <View style={[ui.screen, { backgroundColor: colors.tintBlue }]}>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }} bounces={false}>
        <View style={{ height: insets.top + 290, paddingTop: insets.top + 56, alignItems: 'center', justifyContent: 'center' }}>
          <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onMomentumScrollEnd={(e) => setPhoto(Math.round(e.nativeEvent.contentOffset.x / width))}>
            {(media.length ? media : [null]).map((m, i) => (
              <View key={m?.path ?? i} style={{ width, height: 230, alignItems: 'center', justifyContent: 'center' }}>
                {m && <Image source={productImage(m.path)} accessibilityLabel={m.alt} resizeMode="contain" style={{ width: Math.min(330, width - 40), height: 230 }} />}
              </View>
            ))}
          </ScrollView>
          {media.length > 1 && (
            <View accessibilityLabel={`Photo ${photo + 1} of ${media.length}`} style={{ flexDirection: 'row', gap: 6, marginTop: 4 }}>
              {media.map((m, i) => <View key={m.path} style={{ width: i === photo ? 18 : 6, height: 6, borderRadius: 3, backgroundColor: i === photo ? colors.brandBlue : '#A9BBD6' }} />)}
            </View>
          )}
        </View>

        <View style={{ backgroundColor: colors.surface, borderTopLeftRadius: 32, borderTopRightRadius: 32, paddingHorizontal: 22, paddingTop: 24, paddingBottom: insets.bottom + 24, gap: 16, minHeight: 520 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text accessibilityRole="header" style={{ fontFamily: fonts.display, fontSize: 24, color: colors.brandBlue, letterSpacing: -0.3 }}>{p.name}</Text>
              <Text style={[ui.small, { fontSize: 13 }]}>{[p.model && `Model ${p.model}`, seats === 2 ? 'Two seats' : seats === 1 ? 'One seat' : null].filter(Boolean).join(' · ')}</Text>
            </View>
            {variant && <Text style={{ fontFamily: fonts.bold, fontSize: 20, color: colors.ink }}>{formatGHS(variant.pricePesewas)}</Text>}
          </View>

          {p.features.length > 0 && (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {p.features.slice(0, 4).map((f) => {
                const [, Icon, tone] = featureIcon(f);
                return (
                  <View key={f} style={{ flex: 1, alignItems: 'center', gap: 6, maxWidth: '25%' }}>
                    <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: tone[0], alignItems: 'center', justifyContent: 'center' }}><Icon color={tone[1]} size={22} /></View>
                    <Text style={{ fontFamily: fonts.body, fontSize: 11, lineHeight: 14, color: '#3D362F', textAlign: 'center' }}>{f}</Text>
                  </View>
                );
              })}
            </View>
          )}

          {p.variants.length > 0 && variant && (
            <View accessibilityRole="radiogroup" accessibilityLabel="Colour" style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Text style={[ui.small, { fontSize: 13, width: 64 }]}>Colour</Text>
              {p.variants.map((v) => {
                const on = v.id === variant.id;
                return (
                  <Pressable key={v.id} onPress={() => { setVariantId(v.id); setPhoto(0); }} accessibilityRole="radio" accessibilityLabel={`${v.colour ?? 'Standard'}${v.available === 0 ? ', sold out' : ''}`} accessibilityState={{ checked: on }}
                    style={{ width: 42, height: 42, borderRadius: 21, borderWidth: on ? 2 : 1, borderColor: on ? colors.brandBlue : '#D9D2C4', alignItems: 'center', justifyContent: 'center', opacity: v.available === 0 ? 0.4 : 1 }}>
                    <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: colourHex(v.colour) }} />
                  </Pressable>
                );
              })}
              <Text style={{ fontFamily: fonts.medium, fontSize: 14, color: colors.ink }}>{variant.colour ?? 'Standard'}{variant.available === 0 ? ' · sold out' : ''}</Text>
            </View>
          )}

          {variant && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Stepper bordered label={p.name} value={qty} min={1} max={Math.max(1, Math.min(10, variant.available))} onChange={(n) => setQty(Math.max(1, n))} />
              <View style={{ flex: 1 }}>
                <PrimaryButton label={variant.available === 0 ? 'Sold out' : 'Add to Cart'} disabled={variant.available === 0} icon={<CartIcon color={colors.ink} size={20} />}
                  onPress={() => { add(variant.id, qty); router.navigate('/(tabs)/cart'); }} />
              </View>
            </View>
          )}
          <ProductAlert productId={p.id} soldOut={p.variants.every((v) => v.available === 0)} />

          {strip.some(([, , v]) => v) && (
            <View accessibilityLabel="Specifications" style={{ flexDirection: 'row', backgroundColor: colors.cream, borderRadius: 20, paddingVertical: 14, paddingHorizontal: 6 }}>
              {strip.map(([Icon, label, value], i) => (
                <View key={label} style={{ flex: 1, alignItems: 'center', gap: 4, borderRightWidth: i < 2 ? 1 : 0, borderColor: colors.border, paddingHorizontal: 4 }}>
                  <Icon color={colors.ink} size={22} />
                  <Text style={{ fontFamily: fonts.semibold, fontSize: 12, color: colors.ink }}>{label}</Text>
                  <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.inkSubtle, textAlign: 'center' }}>{typeof value === 'string' ? value : '—'}</Text>
                </View>
              ))}
            </View>
          )}

          {(p.maxRiderWeightKg || p.safetyNotes) && (
            <Text style={[ui.small, { backgroundColor: colors.tintYellow, padding: 14, borderRadius: 16, color: colors.inkMuted, lineHeight: 18 }]}>
              {[p.maxRiderWeightKg ? `Max rider ${p.maxRiderWeightKg} kg.` : null, p.safetyNotes].filter(Boolean).join(' ')}
            </Text>
          )}

          <Reviews productId={p.id} reviews={p.reviews} />
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', top: insets.top + 8, left: 20, right: 20, flexDirection: 'row', justifyContent: 'space-between' }}>
        <CircleButton label="Back" onPress={back}><BackIcon color={colors.ink} size={20} /></CircleButton>
        <CircleButton label={saved ? 'Remove from wishlist' : 'Save to wishlist'} onPress={() => void wishlist.toggle(p.id)}>
          <HeartIcon color={saved ? colors.brandOrange : colors.ink} filled={saved} size={20} />
        </CircleButton>
      </View>
    </View>
  );
}

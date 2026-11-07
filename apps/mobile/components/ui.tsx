import { formatGHS } from '@toymigo/core';
import type { ProductCard as Card } from '@toymigo/api';
import { mediaUrl } from '@toymigo/api';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, type PressableProps } from 'react-native';
import { supabaseUrl } from '@/lib/supabase';
import { colors, fonts, ui } from '@/lib/theme';

export const productImage = (path: string) => ({ uri: mediaUrl(supabaseUrl, 'product-media', path) });

export function PrimaryButton({ label, loading, ...rest }: PressableProps & { label: string; loading?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} {...rest}
      style={({ pressed }) => [ui.primary, (rest.disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
      {loading ? <ActivityIndicator color={colors.ink} /> : <Text style={ui.primaryText}>{label}</Text>}
    </Pressable>
  );
}

const tints = [colors.tintBlue, colors.tintYellow, colors.tintGreen, colors.tintPeach];

export function ProductTile({ product, index }: { product: Card; index: number }) {
  return (
    <Pressable onPress={() => router.push(`/product/${product.slug}`)} accessibilityRole="link" accessibilityLabel={`${product.name}, ${formatGHS(product.pricePesewas)}`} style={([ui.card, { flex: 1, padding: 10, gap: 8 }])}>
        <View style={{ height: 104, borderRadius: 14, backgroundColor: tints[index % 4], overflow: 'hidden' }}>
          {product.image && <Image source={productImage(product.image.path)} accessibilityLabel={product.image.alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
        </View>
        <View style={{ paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>{product.name}</Text>
          {product.model && <Text style={ui.small}>{product.model}</Text>}
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginTop: 2 }}>{formatGHS(product.pricePesewas)}</Text>
          {!product.inStock && <Text style={[ui.small, { color: colors.brandOrangeText }]}>Sold out</Text>}
        </View>
      </Pressable>
  );
}

export function Grid({ items, render }: { items: Card[]; render: (c: Card, i: number) => ReactNode }) {
  const rows: Card[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 12 }}>
          {row.map((c, i) => <View key={c.id} style={{ flex: 1 }}>{render(c, r * 2 + i)}</View>)}
          {row.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

export function Loading() {
  return <View style={{ padding: 40 }}><ActivityIndicator color={colors.brandBlue} accessibilityLabel="Loading" /></View>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" style={[ui.muted, { color: colors.brandOrangeText }]}>{children}</Text>;
}

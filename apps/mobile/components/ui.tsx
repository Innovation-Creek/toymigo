import { formatGHS } from '@toymigo/core';
import type { ProductCard as Card } from '@toymigo/api';
import { mediaUrl } from '@toymigo/api';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ArrowIcon, BackIcon, CartIcon, CheckIcon, HeartIcon, MinusIcon, PlusIcon } from '@/components/icons';
import { supabaseUrl } from '@/lib/supabase';
import { colors, fonts, shadow, ui } from '@/lib/theme';

export const productImage = (path: string) => ({ uri: mediaUrl(supabaseUrl, 'product-media', path) });
export const contentImage = (path: string) => ({ uri: mediaUrl(supabaseUrl, 'content-media', path) });

/** Image tints the design cycles through for product thumbnails. */
export const TINTS = [colors.tintBlue, colors.tintYellow, colors.tintGreen, colors.tintPeach];

const COLOUR_HEX: Record<string, string> = {
  red: '#D93A2B', blue: '#2F7FD8', white: '#FFFFFF', black: '#2B2620', pink: '#EE9BC0', yellow: '#FFCD1F',
  green: '#3FA35B', grey: '#8A8F98', gray: '#8A8F98', orange: '#F2541B', purple: '#8E6CC9',
};
export const colourHex = (name: string | null | undefined) => COLOUR_HEX[(name ?? '').trim().toLowerCase()] ?? colors.borderStrong;

type ButtonVariant = 'accent' | 'blue' | 'outline';
export function PrimaryButton({ label, loading, icon, arrow, variant = 'accent', ...rest }:
  PressableProps & { label: string; loading?: boolean; icon?: ReactNode; arrow?: boolean; variant?: ButtonVariant }) {
  const fg = variant === 'blue' ? '#FFFFFF' : variant === 'outline' ? colors.brandBlue : colors.ink;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} {...rest}
      style={({ pressed }) => [ui.primary,
        variant === 'blue' && { backgroundColor: colors.brandBlue },
        variant === 'outline' && { backgroundColor: colors.surface, borderWidth: 2, borderColor: colors.brandBlue, height: 52 },
        (rest.disabled || loading) && { opacity: 0.5 }, pressed && { opacity: 0.85 }]}>
      {loading ? <ActivityIndicator color={fg} /> : (<>
        {icon}
        <Text style={[ui.primaryText, { color: fg }]}>{label}</Text>
        {arrow && <ArrowIcon color={fg} size={20} />}
      </>)}
    </Pressable>
  );
}

/** 44pt round button: white with shadow (default), solid blue, or accent. */
export function CircleButton({ label, onPress, children, tone = 'white', size = 44, badge, style }:
  { label: string; onPress?: () => void; children: ReactNode; tone?: 'white' | 'blue' | 'accent'; size?: number; badge?: number; style?: StyleProp<ViewStyle> }) {
  const bg = tone === 'blue' ? colors.brandBlue : tone === 'accent' ? colors.accent : colors.surface;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? `${label}, ${badge} new` : label} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [{ width: size, height: size, borderRadius: size / 2, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }, tone === 'white' && shadow, pressed && { opacity: 0.8 }, style]}>
      {children}
      {!!badge && (
        <View style={{ position: 'absolute', top: 5, right: 5, minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 3, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontFamily: fonts.bold, fontSize: 10, color: colors.ink }}>{badge > 9 ? '9+' : badge}</Text>
        </View>
      )}
    </Pressable>
  );
}

/** In-page header from the design: round back button, big blue title, optional subtitle and right slot. */
export function ScreenHeader({ title, subtitle, right, back = true, onBack, backLabel = 'Back' }:
  { title: string; subtitle?: string; right?: ReactNode; back?: boolean; onBack?: () => void; backLabel?: string }) {
  const goBack = onBack ?? (() => (router.canGoBack() ? router.back() : router.replace('/(tabs)')));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 }}>
      {back && <CircleButton label={backLabel} onPress={goBack}><BackIcon color={colors.ink} size={20} /></CircleButton>}
      <View style={{ flex: 1 }}>
        <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: fonts.display, fontSize: 24, color: colors.brandBlue, letterSpacing: -0.3 }}>{title}</Text>
        {subtitle && <Text style={ui.small}>{subtitle}</Text>}
      </View>
      {right}
    </View>
  );
}

/** Screen wrapper for stack screens: cream background, top safe area, standard side padding. */
export function Screen({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const insets = useSafeAreaInsets();
  return <View style={[ui.screen, { paddingTop: insets.top + 8 }, style]}>{children}</View>;
}

export function Chip({ label, selected, onPress }: { label: string; selected?: boolean; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!selected }}
      style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, justifyContent: 'center', backgroundColor: selected ? colors.accent : colors.surface, borderWidth: selected ? 0 : 1, borderColor: colors.border }}>
      <Text style={{ fontFamily: selected ? fonts.semibold : fonts.body, fontSize: 13, color: colors.ink }}>{label}</Text>
    </Pressable>
  );
}

/** Two-or-more option pill switch (e.g. Active / Completed). `onChange` omitted = read-only indicator. */
export function Segmented<T extends string>({ options, value, onChange, label }:
  { options: { value: T; label: string }[]; value: T; onChange?: (v: T) => void; label: string }) {
  return (
    <View accessibilityRole="tablist" accessibilityLabel={label} style={{ flexDirection: 'row', backgroundColor: onChange ? colors.surface : '#F1EADC', borderRadius: 24, padding: 4 }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} disabled={!onChange} onPress={() => onChange?.(o.value)} accessibilityRole="tab" accessibilityState={{ selected: on }}
            style={[{ flex: 1, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' }, on && { backgroundColor: onChange ? colors.accent : colors.surface }, on && !onChange && shadow]}>
            <Text style={{ fontFamily: on ? fonts.semibold : fonts.body, fontSize: 14, color: on ? colors.ink : colors.inkSubtle }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function IconTile({ tone, children, size = 40 }: { tone: readonly [string, string]; children: (color: string) => ReactNode; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size * 0.3, backgroundColor: tone[0], alignItems: 'center', justifyContent: 'center' }}>{children(tone[1])}</View>;
}

export const initials = (name: string | null | undefined, fallback = '?') =>
  (name ?? '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || fallback;

export function Avatar({ name, size = 56 }: { name: string | null | undefined; size?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: '#E7DCF5', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: fonts.semibold, fontSize: size * 0.32, color: '#4A3A6B' }}>{initials(name)}</Text>
    </View>
  );
}

export function Stepper({ value, onChange, min = 1, max = 10, label, bordered }:
  { value: number; onChange: (n: number) => void; min?: number; max?: number; label: string; bordered?: boolean }) {
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={`${label} quantity`} accessibilityValue={{ now: value }}
      style={[{ flexDirection: 'row', alignItems: 'center', borderRadius: 26, paddingHorizontal: 2 }, bordered ? { borderWidth: 1, borderColor: colors.border, height: 52 } : { backgroundColor: colors.cream }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Fewer ${label}`} onPress={() => onChange(value - 1)} disabled={value <= min - 1}
        style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}><MinusIcon color={colors.inkSubtle} size={16} /></Pressable>
      <Text accessibilityLiveRegion="polite" style={{ fontFamily: fonts.semibold, fontSize: 15, minWidth: 18, textAlign: 'center' }}>{value}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={`More ${label}`} onPress={() => onChange(Math.min(max, value + 1))} disabled={value >= max}
        style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center', opacity: value >= max ? 0.4 : 1 }}><PlusIcon color={colors.ink} size={16} /></Pressable>
    </View>
  );
}

export function Checkbox({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => onChange(!checked)} style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start' }}>
      <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: 2, borderColor: checked ? colors.brandBlue : colors.borderStrong, backgroundColor: checked ? colors.brandBlue : colors.surface, alignItems: 'center', justifyContent: 'center' }}>
        {checked && <CheckIcon color="#FFFFFF" size={16} strokeWidth={3} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

export function SaveButton({ saved, name, onPress, size = 20, round }: { saved: boolean; name: string; onPress: () => void; size?: number; round?: boolean }) {
  return (
    <Pressable onPress={onPress} hitSlop={10} accessibilityRole="button" accessibilityState={{ selected: saved }}
      accessibilityLabel={saved ? `Remove ${name} from wishlist` : `Save ${name}`}
      style={round ? { width: 32, height: 32, borderRadius: 16, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' } : undefined}>
      <HeartIcon color={saved ? colors.brandOrange : colors.ink} filled={saved} size={size} strokeWidth={1.8} />
    </Pressable>
  );
}

export function ProductTile({ product, index, saved, onToggleSave, onAddToCart, subtitle }:
  { product: Card; index: number; saved?: boolean; onToggleSave?: () => void; onAddToCart?: () => void; subtitle?: string }) {
  // The buttons are siblings of the link, not children, so screen readers can reach each one.
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 20, flex: 1 }}>
      <Pressable onPress={() => router.push(`/product/${product.slug}`)} accessibilityRole="link" accessibilityLabel={`${product.name}, ${formatGHS(product.pricePesewas)}${product.inStock ? '' : ', sold out'}`}
        style={{ padding: 10, gap: 8 }}>
        <View style={{ height: 104, borderRadius: 14, backgroundColor: TINTS[index % 4], overflow: 'hidden' }}>
          {product.image && <Image source={productImage(product.image.path)} accessibilityLabel={product.image.alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
        </View>
        <View style={{ paddingLeft: 4, paddingRight: onAddToCart ? 48 : 28, paddingBottom: 2, gap: 1 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 14, color: colors.ink }}>{product.name}</Text>
          {(subtitle ?? product.model) && <Text style={{ fontFamily: fonts.body, fontSize: 11, color: colors.inkSubtle }}>{subtitle ?? product.model}</Text>}
          <Text style={{ fontFamily: fonts.bold, fontSize: 14, color: colors.ink, marginTop: 2 }}>{formatGHS(product.pricePesewas)}</Text>
          {!product.inStock && <Text style={[ui.small, { color: colors.brandOrangeText }]}>Sold out</Text>}
        </View>
      </Pressable>
      {onToggleSave && (onAddToCart
        ? <View style={{ position: 'absolute', top: 16, right: 16 }}><SaveButton saved={!!saved} name={product.name} onPress={onToggleSave} size={16} round /></View>
        : <View style={{ position: 'absolute', right: 14, bottom: 14 }}><SaveButton saved={!!saved} name={product.name} onPress={onToggleSave} /></View>)}
      {onAddToCart && (
        <View style={{ position: 'absolute', right: 10, bottom: 10 }}>
          <CircleButton label={`Add ${product.name} to cart`} tone="accent" onPress={onAddToCart}><CartIcon color={colors.ink} size={18} /></CircleButton>
        </View>
      )}
    </View>
  );
}

/** Search result row: thumbnail, name, model · seats · battery, price, round add button. */
export function ProductRow({ product, index, onAdd }: { product: Card; index: number; onAdd?: () => void }) {
  const meta = [product.model, product.seats ? `${product.seats} seat${product.seats > 1 ? 's' : ''}` : null, product.battery].filter(Boolean).join(' · ');
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 20, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <Pressable onPress={() => router.push(`/product/${product.slug}`)} accessibilityRole="link" accessibilityLabel={`${product.name}, ${product.inStock ? formatGHS(product.pricePesewas) : 'sold out'}`}
        style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 92, height: 84, borderRadius: 14, backgroundColor: TINTS[index % 4], overflow: 'hidden' }}>
          {product.image && <Image source={productImage(product.image.path)} accessibilityLabel={product.image.alt} resizeMode="contain" style={{ width: '100%', height: '100%' }} />}
        </View>
        <View style={{ flex: 1, gap: 3 }}>
          <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: colors.ink }}>{product.name}</Text>
          {!!meta && <Text style={ui.small}>{meta}</Text>}
          <Text style={{ fontFamily: fonts.bold, fontSize: 15, color: colors.ink }}>{product.inStock ? formatGHS(product.pricePesewas) : 'Sold out'}</Text>
        </View>
      </Pressable>
      {onAdd && product.inStock && <CircleButton label={`Add ${product.name} to cart`} tone="accent" onPress={onAdd}><PlusIcon color={colors.ink} size={20} /></CircleButton>}
    </View>
  );
}

export function Grid({ items, render }: { items: Card[]; render: (c: Card, i: number) => ReactNode }) {
  const rows: Card[][] = [];
  for (let i = 0; i < items.length; i += 2) rows.push(items.slice(i, i + 2));
  return (
    <View style={{ gap: 12 }}>
      {rows.map((row, r) => (
        <View key={row.map((c) => c.id).join()} style={{ flexDirection: 'row', gap: 12 }}>
          {row.map((c, i) => <View key={c.id} style={{ flex: 1 }}>{render(c, r * 2 + i)}</View>)}
          {row.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}
    </View>
  );
}

/** White grouped-list card with hairline separators between children. */
export function ListCard({ children }: { children: ReactNode[] }) {
  const items = children.filter(Boolean);
  return (
    <View style={{ backgroundColor: colors.surface, borderRadius: 20, paddingHorizontal: 14 }}>
      {items.map((c, i) => <View key={i} style={i > 0 ? { borderTopWidth: 1, borderColor: '#EFE6D6' } : undefined}>{c}</View>)}
    </View>
  );
}

export function SectionLabel({ children }: { children: string }) {
  return <Text style={{ fontFamily: fonts.semibold, fontSize: 12, letterSpacing: 0.6, color: colors.inkSubtle, textTransform: 'uppercase', marginTop: 6 }}>{children}</Text>;
}

export function Loading() {
  return <View style={{ padding: 40 }}><ActivityIndicator color={colors.brandBlue} accessibilityLabel="Loading" /></View>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  return <Text accessibilityRole="alert" style={[ui.muted, { color: colors.brandOrangeText }]}>{children}</Text>;
}

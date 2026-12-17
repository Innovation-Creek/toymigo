import type { listBanners } from '@toymigo/api';
import { appPathForLink } from '@toymigo/core';
import { router, type Href } from 'expo-router';
import { Image, Linking, Pressable, ScrollView, useWindowDimensions } from 'react-native';
import { contentImage } from '@/components/ui';
import { colors } from '@/lib/theme';

type Banner = Awaited<ReturnType<typeof listBanners>>[number];

function open(link: string) {
  const path = appPathForLink(link);
  // appPathForLink only returns routes that exist in app/.
  if (path) router.push(path as Href);
  else if (link.startsWith('https://')) void Linking.openURL(link).catch(() => undefined);
}

/** Home hero banners: one per swipe, phone-size image, 2:1. */
export function HeroBanners({ banners, inset }: { banners: Banner[]; inset: number }) {
  const width = useWindowDimensions().width - inset * 2;
  if (!banners.length) return null;
  return (
    <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} snapToInterval={width} decelerationRate="fast" style={{ flexGrow: 0 }}>
      {banners.map((b) => {
        const label = b.alt ?? b.title ?? 'Banner';
        const image = <Image source={contentImage(b.image_mobile_path)} accessibilityIgnoresInvertColors
          style={{ width, aspectRatio: 2, borderRadius: 18, backgroundColor: colors.surface }} />;
        const link = b.link_url;
        return link
          ? <Pressable key={b.id} onPress={() => open(link)} accessibilityRole="link" accessibilityLabel={label}>{image}</Pressable>
          : <Pressable key={b.id} disabled accessible accessibilityRole="image" accessibilityLabel={label}>{image}</Pressable>;
      })}
    </ScrollView>
  );
}

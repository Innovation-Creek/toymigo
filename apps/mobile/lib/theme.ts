import { colors, radii } from '@toymigo/design-tokens';
import { StyleSheet } from 'react-native';

export { colors, radii };
export const fonts = { display: 'Fredoka_600SemiBold', displayBold: 'Fredoka_700Bold', body: 'Outfit_400Regular', medium: 'Outfit_500Medium', semibold: 'Outfit_600SemiBold', bold: 'Outfit_700Bold' };

/** Icon-tile and badge pairs used across the design canvas (background, foreground). */
export const tiles = {
  yellow: ['#FFF1C2', '#7A5A00'], peach: ['#FFE4D6', '#A8360A'], blue: ['#E3ECF9', '#0B4DB0'],
  green: ['#DDEEE6', '#2F6E58'], lavender: ['#E7DCF5', '#4A3A6B'],
} as const;
export const shadow = { shadowColor: '#785F32', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 } as const;

export const ui = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.cream },
  pad: { paddingHorizontal: 20 },
  h1: { fontFamily: fonts.display, fontSize: 32, lineHeight: 36, color: colors.brandBlue },
  h2: { fontFamily: fonts.display, fontSize: 18, color: colors.ink },
  body: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  muted: { fontFamily: fonts.body, fontSize: 14, color: colors.inkMuted },
  small: { fontFamily: fonts.body, fontSize: 12, color: colors.inkSubtle },
  card: { backgroundColor: colors.surface, borderRadius: radii.lg, padding: 14, shadowColor: '#785F32', shadowOpacity: 0.1, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: 2 },
  primary: { height: 56, borderRadius: 28, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  primaryText: { fontFamily: fonts.semibold, fontSize: 17, color: colors.ink },
  secondary: { height: 48, borderRadius: 24, borderWidth: 1.5, borderColor: colors.borderStrong, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  input: { height: 54, borderRadius: 16, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.surface, paddingHorizontal: 16, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  label: { fontFamily: fonts.semibold, fontSize: 14, color: colors.ink, marginBottom: 6 },
});

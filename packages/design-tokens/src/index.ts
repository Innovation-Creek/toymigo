// From the "ToyMigo App" design canvas (Nov 2026). Brand blue/orange come from the logo.
export const colors = {
  brandBlue: '#0B4DB0',
  brandOrange: '#F2541B',
  brandOrangeText: '#C2410C', // orange that passes 4.5:1 on yellow
  accent: '#FFCD1F',
  cream: '#FBF6EC',
  surface: '#FFFFFF',
  ink: '#2B2620',
  inkMuted: '#4A433B',
  inkSubtle: '#6B6359',
  border: '#E6DCC8',
  borderStrong: '#D9CDB6',
  success: '#2F8A6C',
  tintBlue: '#EAF1FB',
  tintYellow: '#FFF4D6',
  tintGreen: '#EAF3EE',
  tintPeach: '#FBEADF',
} as const;

export const fonts = {
  display: "'Fredoka', sans-serif",
  body: "'Outfit', sans-serif",
} as const;

export const radii = { sm: 14, md: 18, lg: 20, xl: 32, pill: 9999 } as const;

export const spacing = { xs: 4, sm: 8, md: 12, lg: 20, xl: 24, xxl: 32 } as const;

export const fontSizes = {
  xs: 11,
  sm: 12,
  base: 15,
  md: 17,
  lg: 18,
  xl: 22,
  xxl: 32,
  display: 48,
} as const;

export const colors = {
  surface: '#FFFFFF',
  onSurface: '#09090B',
  surfaceSecondary: '#F4F4F5',
  onSurfaceSecondary: '#18181B',
  surfaceTertiary: '#E4E4E7',
  surfaceInverse: '#09090B',
  onSurfaceInverse: '#FFFFFF',
  brand: '#EF4444',
  onBrand: '#FFFFFF',
  brandTertiary: '#FEE2E2',
  onBrandTertiary: '#991B1B',
  success: '#16A34A',
  warning: '#EAB308',
  muted: '#71717A',
  border: '#E4E4E7',
  borderStrong: '#09090B',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
};

export const radius = { none: 0 };

export const fonts = {
  regular: 'SpaceGrotesk-Regular',
  medium: 'SpaceGrotesk-Medium',
  bold: 'SpaceGrotesk-Bold',
  mono: 'JetBrainsMono-Regular',
  monoBold: 'JetBrainsMono-Bold',
};

export const PAPER_TEXTURE =
  'https://images.pexels.com/photos/28380286/pexels-photo-28380286.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940';

export const RARITY: Record<
  string,
  { bg: string; fg: string }
> = {
  COMMON: { bg: '#71717A', fg: '#FFFFFF' },
  UNCOMMON: { bg: '#16A34A', fg: '#FFFFFF' },
  RARE: { bg: '#EF4444', fg: '#FFFFFF' },
  LEGENDARY: { bg: '#EAB308', fg: '#09090B' },
};

export function rarityStyle(rarity: string) {
  return RARITY[rarity] ?? RARITY.COMMON;
}

/** Image 2 brand system: electric violet, neon pink and electric cyan. */
export const palette = {
  violet: '#8B5CF6',
  violetStrong: '#713FE3',
  pink: '#FF3D9A',
  cyan: '#36D9FF',
  white: '#FFFFFF',
  ink: '#211334',
  muted: '#716783',
  success: '#39DCA4',
  warning: '#FFC857',
  danger: '#FF617D',
  light: '#F8F5FF',
} as const;

/** Backwards-compatible names used by the vector brand illustrations. */
export const cyberpunkPalette = {
  deepPurple: '#080410',
  darkPurple: '#10091D',
  purple: '#1B1030',
  magenta: palette.pink,
  neonPink: palette.pink,
  neonPurple: palette.violet,
  electricBlue: palette.cyan,
  white: palette.white,
  textMuted: '#B8AFCB',
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
  light: palette.light,
} as const;

export interface ThemeColors {
  mode: 'dark' | 'light';
  background: string;
  backgroundAlt: string;
  surface: string;
  surfaceElevated: string;
  border: string;
  primary: string;
  primaryStrong: string;
  accent: string;
  cyan: string;
  text: string;
  textSecondary: string;
  textOnPrimary: string;
  success: string;
  warning: string;
  danger: string;
  overlay: string;
  inputBackground: string;
  tabBar: string;
  gradient: readonly [string, string, ...string[]];
  buttonGradient: readonly [string, string, ...string[]];
}

export const darkColors: ThemeColors = {
  mode: 'dark',
  background: cyberpunkPalette.deepPurple,
  backgroundAlt: cyberpunkPalette.darkPurple,
  surface: 'rgba(25, 15, 43, 0.94)',
  surfaceElevated: '#1D1232',
  border: 'rgba(139, 92, 246, 0.30)',
  primary: palette.violet,
  primaryStrong: palette.violetStrong,
  accent: palette.pink,
  cyan: palette.cyan,
  text: '#FCFAFF',
  textSecondary: '#B8AFCB',
  textOnPrimary: palette.white,
  success: palette.success,
  warning: palette.warning,
  danger: palette.danger,
  overlay: 'rgba(8, 4, 16, 0.86)',
  inputBackground: 'rgba(139, 92, 246, 0.09)',
  tabBar: 'rgba(13, 8, 23, 0.98)',
  gradient: ['#080410', '#10091D', '#1A0F2D'],
  buttonGradient: [palette.pink, palette.violet],
};

export const lightColors: ThemeColors = {
  mode: 'light',
  background: palette.light,
  backgroundAlt: '#F0EAFE',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  border: 'rgba(113, 63, 227, 0.18)',
  primary: palette.violet,
  primaryStrong: palette.violetStrong,
  accent: '#D9267E',
  cyan: '#078AA8',
  text: '#241638',
  textSecondary: '#665B78',
  textOnPrimary: '#FFFFFF',
  success: '#14865F',
  warning: '#A76500',
  danger: '#C92F52',
  overlay: 'rgba(24, 13, 42, 0.46)',
  inputBackground: '#F5F0FF',
  tabBar: 'rgba(255, 255, 255, 0.98)',
  gradient: ['#FBF9FF', '#F6F1FF', '#EEE7FF'],
  buttonGradient: [palette.violet, palette.violetStrong],
};

export const trafficColors = {
  FLUIDE: palette.success,
  DENSE: palette.warning,
  BLOQUE: palette.danger,
} as const;

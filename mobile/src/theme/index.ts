import { useColorScheme } from 'react-native';
import { useThemeStore } from '../store/themeStore';
import { darkColors, lightColors, type ThemeColors } from './colors';

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './effects';

/** Renvoie la palette active selon la préférence utilisateur (sombre par défaut). */
export function useTheme(): ThemeColors {
  const preference = useThemeStore((s) => s.preference);
  const system = useColorScheme();
  const mode = preference === 'SYSTEM' ? (system === 'light' ? 'light' : 'dark') : preference === 'LIGHT' ? 'light' : 'dark';
  return mode === 'dark' ? darkColors : lightColors;
}

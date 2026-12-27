import { Platform, type ViewStyle } from 'react-native';

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, display: 40 } as const;

export const radius = { xs: 8, sm: 12, md: 16, lg: 20, xl: 24, xxl: 28, pill: 999 } as const;

/** Ombre discrète homogène (cahier des charges : « ombres discrètes »). */
export const shadow = (elevation = 6, color = '#000'): ViewStyle =>
  Platform.select<ViewStyle>({
    ios: {
      shadowColor: color,
      shadowOpacity: 0.18,
      shadowRadius: elevation * 1.6,
      shadowOffset: { width: 0, height: Math.round(elevation / 2) },
    },
    default: { elevation },
  }) as ViewStyle;

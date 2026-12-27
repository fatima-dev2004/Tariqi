import { ViewStyle } from 'react-native';
import { palette } from './colors';

/**
 * Effets néon pour le thème cyberpunk
 * Compatible web (box-shadow) et native (shadowColor)
 */
export const neonGlow = {
  purple: {
    shadowColor: palette.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.36,
    shadowRadius: 18,
    elevation: 7,
  } as ViewStyle,

  pink: {
    shadowColor: palette.pink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 7,
  } as ViewStyle,

  magenta: {
    shadowColor: palette.pink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 5,
  } as ViewStyle,

  subtle: {
    shadowColor: palette.violet,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 3,
  } as ViewStyle,
};

/**
 * Bordures néon lumineuses
 */
export const neonBorder = {
  purple: {
    borderWidth: 1,
    borderColor: palette.violet,
    ...neonGlow.subtle,
  } as ViewStyle,

  pink: {
    borderWidth: 1,
    borderColor: palette.pink,
    shadowColor: palette.pink,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 3,
  } as ViewStyle,
};

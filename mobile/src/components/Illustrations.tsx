import React from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { cyberpunkPalette, palette } from '../theme/colors';

/** Illustrations vectorielles originales (route intelligente, carte, itinéraires, communauté). */

export function SmartRoadIllustration({ width = 320, height = 220 }: { width?: number; height?: number }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 320 220">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.violet} stopOpacity="0.45" />
          <Stop offset="1" stopColor={cyberpunkPalette.deepPurple} stopOpacity="0" />
        </LinearGradient>
        <LinearGradient id="road" x1="0" y1="1" x2="0" y2="0">
          <Stop offset="0" stopColor={palette.pink} />
          <Stop offset="1" stopColor={cyberpunkPalette.darkPurple} />
        </LinearGradient>
        <LinearGradient id="tower" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={palette.pink} stopOpacity="0.95" />
          <Stop offset="1" stopColor={palette.violet} stopOpacity="0.35" />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="320" height="220" fill="url(#sky)" />
      <G opacity={0.85}>
        <Rect x="30" y="70" width="22" height="70" rx="3" fill="url(#tower)" />
        <Rect x="58" y="45" width="18" height="95" rx="3" fill="url(#tower)" />
        <Rect x="82" y="85" width="26" height="55" rx="3" fill="url(#tower)" />
        <Rect x="214" y="60" width="20" height="80" rx="3" fill="url(#tower)" />
        <Rect x="240" y="35" width="16" height="105" rx="3" fill="url(#tower)" />
        <Rect x="262" y="80" width="28" height="60" rx="3" fill="url(#tower)" />
        <Path d="M150 140 L150 30 L156 18 L162 30 L162 140 Z" fill="url(#tower)" />
      </G>
      <Path d="M120 140 L200 140 L300 220 L20 220 Z" fill="url(#road)" />
      <Path d="M160 146 L160 160 M160 170 L160 186 M160 198 L160 218" stroke={palette.pink} strokeWidth="4" strokeLinecap="round" />
      <Path d="M122 140 L22 220" stroke={palette.violet} strokeWidth="2" opacity={0.8} />
      <Path d="M198 140 L298 220" stroke={palette.violet} strokeWidth="2" opacity={0.8} />
      <Circle cx="70" cy="40" r="5" fill={palette.pink} />
      <Circle cx="248" cy="25" r="4" fill={palette.cyan} />
      <Path d="M70 40 Q 160 -5 248 25" stroke={palette.pink} strokeWidth="1.5" strokeDasharray="4 5" fill="none" opacity={0.8} />
    </Svg>
  );
}

export function LiveTrafficIllustration({ size = 240 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Rect x="20" y="20" width="200" height="200" rx="36" fill={cyberpunkPalette.darkPurple} />
      <Path d="M20 80 H220 M20 160 H220 M80 20 V220 M160 20 V220" stroke="#392450" strokeWidth="14" />
      <Path d="M20 80 H110" stroke={palette.cyan} strokeWidth="8" strokeLinecap="round" />
      <Path d="M110 80 H220" stroke={palette.warning} strokeWidth="8" strokeLinecap="round" />
      <Path d="M80 20 V120" stroke={palette.cyan} strokeWidth="8" strokeLinecap="round" />
      <Path d="M80 120 V220" stroke={palette.danger} strokeWidth="8" strokeLinecap="round" />
      <Path d="M20 160 H220" stroke={palette.success} strokeWidth="8" strokeLinecap="round" />
      <Path d="M160 20 V220" stroke={palette.warning} strokeWidth="8" strokeLinecap="round" />
      <Circle cx="120" cy="120" r="26" fill={palette.violet} opacity={0.3} />
      <Circle cx="120" cy="120" r="12" fill={palette.violet} stroke="#fff" strokeWidth="4" />
      <Circle cx="80" cy="185" r="11" fill={palette.pink} />
      <Path d="M80 179 V187 M80 191 V192" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

export function RoutesIllustration({ size = 240 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Rect x="20" y="20" width="200" height="200" rx="36" fill={cyberpunkPalette.darkPurple} />
      <Path d="M50 190 C 60 120, 120 150, 120 100 S 170 60, 190 50" stroke={palette.pink} strokeWidth="8" fill="none" strokeLinecap="round" />
      <Path d="M50 190 C 110 200, 150 170, 170 120 S 185 70, 190 50" stroke={palette.warning} strokeWidth="6" fill="none" strokeLinecap="round" opacity={0.8} />
      <Path d="M50 190 C 40 130, 70 80, 130 70 S 180 55, 190 50" stroke={palette.cyan} strokeWidth="6" fill="none" strokeLinecap="round" opacity={0.8} />
      <Circle cx="50" cy="190" r="12" fill={palette.violet} stroke="#fff" strokeWidth="4" />
      <Path d="M190 30 C 178 30 172 40 172 48 C 172 62 190 76 190 76 C 190 76 208 62 208 48 C 208 40 202 30 190 30 Z" fill={palette.pink} />
      <Circle cx="190" cy="48" r="6" fill="#fff" />
    </Svg>
  );
}

export function CommunityIllustration({ size = 240 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 240 240">
      <Rect x="20" y="20" width="200" height="200" rx="36" fill={cyberpunkPalette.darkPurple} />
      <Path d="M120 50 L190 170 H50 Z" fill={palette.warning} />
      <Path d="M120 90 V135" stroke={cyberpunkPalette.darkPurple} strokeWidth="12" strokeLinecap="round" />
      <Circle cx="120" cy="153" r="7" fill={cyberpunkPalette.darkPurple} />
      <Circle cx="60" cy="70" r="16" fill={palette.cyan} />
      <Circle cx="185" cy="80" r="13" fill={palette.success} />
      <Circle cx="190" cy="195" r="14" fill={palette.violet} />
      <Path d="M60 86 Q 80 120 95 130 M185 93 Q 170 120 150 128 M178 186 Q 160 175 150 170" stroke="#B8AFCB" strokeWidth="2" strokeDasharray="4 4" fill="none" />
    </Svg>
  );
}

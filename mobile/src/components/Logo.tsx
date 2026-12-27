import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { fonts, palette, useTheme } from '../theme';

interface Props {
  size?: number;
  showText?: boolean;
  subtitle?: boolean;
}

/** Logo TARIQI : route intelligente en perspective, dégradé violet → rose néon. */
export function LogoMark({ size = 48 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityLabel="Logo TARIQI">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={palette.violet} />
          <Stop offset="1" stopColor={palette.pink} />
        </LinearGradient>
        <LinearGradient id="road" x1="0" y1="1" x2="1" y2="0">
          <Stop offset="0" stopColor="#FFFFFF" stopOpacity="0.95" />
          <Stop offset="1" stopColor={palette.pink} />
        </LinearGradient>
      </Defs>
      <Rect x="0" y="0" width="64" height="64" rx="16" fill="url(#bg)" />
      <Path d="M14 56 C 22 40, 30 26, 50 10 L 56 14 C 40 28, 32 42, 28 56 Z" fill="url(#road)" />
      <Path d="M24 50 C 29 41, 34 33, 46 21" stroke="#1A0B2E" strokeWidth="2.2" strokeDasharray="4 4" fill="none" />
      <Path d="M10 20 h14" stroke={palette.pink} strokeWidth="3" strokeLinecap="round" />
      <Path d="M17 20 v18" stroke={palette.pink} strokeWidth="3" strokeLinecap="round" />
    </Svg>
  );
}

export function Logo({ size = 48, showText = true, subtitle = true }: Props) {
  const c = useTheme();
  return (
    <View style={styles.row} accessible accessibilityRole="header" accessibilityLabel="TARIQI Smart City Mobility">
      <LogoMark size={size} />
      {showText && (
        <View style={{ marginLeft: 10 }}>
          <Text style={[styles.title, { color: c.text, fontSize: size * 0.5 }]}>
            TARIQI
          </Text>
          {subtitle && <Text style={[styles.subtitle, { color: c.accent }]}>Move Beyond.</Text>}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontFamily: fonts.extrabold, letterSpacing: 1 },
  subtitle: { fontFamily: fonts.medium, fontSize: 12, marginTop: -2 },
});

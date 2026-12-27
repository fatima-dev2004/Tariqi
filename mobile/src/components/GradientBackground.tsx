import React from 'react';
import { StyleSheet, View, type ViewStyle, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme';
import { CyberpunkCity } from './CyberpunkCity';

export function GradientBackground({ children, style }: { children?: React.ReactNode; style?: ViewStyle }) {
  const c = useTheme();
  const { width } = useWindowDimensions();
  return (
    <View style={[styles.fill, { backgroundColor: c.background }, style]}>
      <LinearGradient colors={c.gradient} style={StyleSheet.absoluteFill} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} />
      <View pointerEvents="none" style={[styles.city, { opacity: c.mode === 'dark' ? 0.11 : 0.035 }]}>
        <CyberpunkCity width={Math.max(300, width * 0.9)} height={205} />
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, overflow: 'hidden' },
  city: { position: 'absolute', right: -100, bottom: -48 },
});

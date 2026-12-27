import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { neonGlow, radius, shadow, useTheme } from '../theme';

interface Props {
  children: React.ReactNode;
  style?: ViewStyle | ViewStyle[];
  onPress?: () => void;
  highlighted?: boolean;
  accessibilityLabel?: string;
}

export function Card({ children, style, onPress, highlighted, accessibilityLabel }: Props) {
  const c = useTheme();
  const base = [
    styles.card,
    { backgroundColor: c.surface, borderColor: highlighted ? c.accent : c.border },
    highlighted && { borderWidth: 1.5 },
    highlighted ? neonGlow.subtle : shadow(c.mode === 'dark' ? 8 : 3, c.mode === 'dark' ? '#000' : '#6F39E8'),
    style,
  ];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [base, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}
    >
      {children}</Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.xl, padding: 18, borderWidth: 1 },
});

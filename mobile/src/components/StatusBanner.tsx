import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { radius, spacing, typography, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

/** Bandeau d'état explicite (ex. « Trafic temps réel non configuré »). */
export function StatusBanner({
  message,
  tone = 'info',
  icon,
}: {
  message: string;
  tone?: 'info' | 'warning' | 'success' | 'danger';
  icon?: IconName;
}) {
  const c = useTheme();
  const color = { info: c.cyan, warning: c.warning, success: c.success, danger: c.danger }[tone];
  return (
    <View
      style={[styles.banner, { backgroundColor: `${color}18`, borderColor: `${color}55` }]}
      accessibilityRole="text"
      accessibilityLiveRegion="polite"
    >
      <Ionicons name={icon ?? (tone === 'success' ? 'checkmark-circle' : 'information-circle')} size={18} color={color} />
      <Text style={[typography.small, { color: c.text, flex: 1, marginLeft: spacing.sm }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    marginVertical: spacing.sm,
  },
});

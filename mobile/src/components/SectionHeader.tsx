import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts, spacing, typography, useTheme } from '../theme';

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const c = useTheme();
  return (
    <View style={styles.row}>
      <Text style={[typography.h3, { color: c.text }]} accessibilityRole="header">
        {title}
      </Text>
      {action && onAction ? (
        <Pressable onPress={onAction} hitSlop={8} accessibilityRole="button" style={styles.action}>
          <Text style={{ color: c.primary, fontFamily: fonts.semibold, fontSize: 13 }}>{action}</Text>
          <Ionicons name="arrow-forward" size={14} color={c.primary} style={{ marginLeft: 4 }} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.md,
  },
  action: { flexDirection: 'row', alignItems: 'center' },
});

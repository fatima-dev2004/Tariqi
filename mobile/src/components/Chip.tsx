import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { fonts, radius, spacing, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

export function Chip({
  label,
  selected,
  onPress,
  icon,
  count,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  count?: number;
}) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? c.primary : c.inputBackground,
          borderColor: selected ? c.primary : c.border,
          opacity: pressed ? 0.82 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      {icon ? <Ionicons name={icon} size={14} color={selected ? '#fff' : c.textSecondary} style={{ marginRight: 6 }} /> : null}
      <Text style={[styles.text, { color: selected ? '#fff' : c.text }]}>{label}</Text>
      {count !== undefined && count > 0 ? (
        <Text style={[styles.count, { color: selected ? '#fff' : c.accent }]}>{count}</Text>
      ) : null}
    </Pressable>
  );
}

export function ChipRow<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: IconName; count?: number }[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm, paddingVertical: 4 }}>
      {options.map((o) => (
        <Chip key={o.value} label={o.label} icon={o.icon} count={o.count} selected={o.value === value} onPress={() => onChange(o.value)} />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    height: 38,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  text: { fontFamily: fonts.semibold, fontSize: 13 },
  count: { fontFamily: fonts.bold, fontSize: 12, marginLeft: 6 },
});

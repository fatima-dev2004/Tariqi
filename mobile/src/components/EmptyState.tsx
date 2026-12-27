import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from './AppButton';
import { spacing, typography, useTheme } from '../theme';
import type { IconName } from '../utils/labels';

interface Props {
  icon?: IconName;
  title: string;
  message?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error' | 'info';
}

export function EmptyState({ icon = 'leaf-outline', title, message, actionLabel, onAction, tone = 'neutral' }: Props) {
  const c = useTheme();
  const color = tone === 'error' ? c.danger : tone === 'info' ? c.cyan : c.accent;
  return (
    <View style={styles.wrap} accessible accessibilityLabel={`${title}. ${message ?? ''}`}>
      <View style={[styles.iconWrap, { backgroundColor: `${color}1F`, borderColor: `${color}55` }]}>
        <Ionicons name={icon} size={30} color={color} />
      </View>
      <Text style={[typography.h3, { color: c.text, textAlign: 'center' }]}>{title}</Text>
      {message ? (
        <Text style={[typography.small, { color: c.textSecondary, textAlign: 'center', marginTop: 6 }]}>{message}</Text>
      ) : null}
      {actionLabel && onAction ? (
        <AppButton title={actionLabel} onPress={onAction} variant="secondary" size="md" style={{ marginTop: spacing.lg, minWidth: 180 }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, paddingHorizontal: spacing.xl },
  iconWrap: {
    width: 68,
    height: 68,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.lg,
    borderWidth: 1,
  },
});

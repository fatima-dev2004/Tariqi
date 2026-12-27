import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { spacing, typography, useTheme } from '../theme';

interface Props {
  title: string;
  subtitle?: string;
  back?: boolean;
  right?: React.ReactNode;
}

export function ScreenHeader({ title, subtitle, back = true, right }: Props) {
  const c = useTheme();
  const navigation = useNavigation();
  return (
    <View style={styles.row}>
      {back && navigation.canGoBack() ? (
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel="Retour"
          style={[styles.back, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}
        >
          <Ionicons name="chevron-back" size={22} color={c.text} />
        </Pressable>
      ) : null}
      <View style={{ flex: 1 }}>
        <Text style={[typography.h2, { color: c.text }]} numberOfLines={1} accessibilityRole="header">
          {title}
        </Text>
        {subtitle ? <Text style={[typography.small, { color: c.textSecondary }]}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingTop: spacing.md, paddingBottom: spacing.lg },
  back: { width: 42, height: 42, borderRadius: 15, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});

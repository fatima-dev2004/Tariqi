import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts, radius } from '../theme';
import { severityMeta } from '../utils/labels';
import type { Severity } from '../types';

export function SeverityBadge({ severity }: { severity: Severity }) {
  const meta = severityMeta[severity];
  return (
    <View style={[styles.badge, { backgroundColor: `${meta.color}22`, borderColor: `${meta.color}66` }]} accessibilityLabel={`Gravité ${meta.label}`}>
      <View style={[styles.dot, { backgroundColor: meta.color }]} />
      <Text style={[styles.text, { color: meta.color }]}>{meta.label}</Text>
    </View>
  );
}

export function Pill({ label, color }: { label: string; color: string }) {
  return (
    <View style={[styles.badge, { backgroundColor: `${color}22`, borderColor: `${color}66` }]}>
      <Text style={[styles.text, { color }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  text: { fontFamily: fonts.semibold, fontSize: 11 },
});

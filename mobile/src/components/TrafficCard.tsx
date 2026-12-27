import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { fonts, radius, trafficColors, useTheme } from '../theme';
import { trafficMeta } from '../utils/labels';
import type { TrafficLevel } from '../types';

/** Tuile d'état du trafic. percent = null lorsque le flux temps réel n'est pas configuré. */
export function TrafficCard({ level, percent }: { level: TrafficLevel; percent: number | null }) {
  const c = useTheme();
  const color = trafficColors[level];
  const label = trafficMeta[level].label;
  return (
    <View
      style={[styles.card, { borderColor: `${color}55` }]}
      accessible
      accessibilityLabel={`Trafic ${label} : ${percent === null ? 'donnée indisponible' : `${percent} pour cent`}`}
    >
      <LinearGradient colors={[`${color}33`, `${color}0A`]} style={StyleSheet.absoluteFill} />
      <Ionicons name="car-sport" size={24} color={color} />
      <Text style={[styles.label, { color: c.text }]}>{label}</Text>
      <Text style={[styles.value, { color: percent === null ? c.textSecondary : c.text }]}>
        {percent === null ? '—' : `${Math.round(percent)}%`}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, borderRadius: radius.md, padding: 12, borderWidth: 1, overflow: 'hidden', minHeight: 88 },
  label: { fontFamily: fonts.semibold, fontSize: 14, marginTop: 6 },
  value: { fontFamily: fonts.bold, fontSize: 15, marginTop: 2 },
});

import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, UrlTile } from './PlatformMap';
import { Ionicons } from '@expo/vector-icons';
import { darkMapStyle } from './mapStyle';
import { fonts, radius, useTheme } from '../theme';
import { categoryMeta } from '../utils/labels';
import { trafficService } from '../services/trafficService';
import type { LatLng, Report } from '../types';

interface Props {
  center: LatLng;
  reports: Report[];
  liveTraffic: boolean;
  onPress: () => void;
  height?: number;
}

/** Aperçu de carte non interactif (accueil) : position, incidents et trafic si disponible. */
export function MapPreview({ center, reports, liveTraffic, onPress, height = 170 }: Props) {
  const c = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.wrap, { height, borderColor: c.border }]}
      accessibilityRole="button"
      accessibilityLabel="Ouvrir la carte du trafic"
    >
      <MapView
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
        scrollEnabled={false}
        zoomEnabled={false}
        rotateEnabled={false}
        pitchEnabled={false}
        toolbarEnabled={false}
        customMapStyle={c.mode === 'dark' ? darkMapStyle : []}
        userInterfaceStyle={c.mode}
        region={{ ...center, latitudeDelta: 0.045, longitudeDelta: 0.045 }}
        liteMode
      >
        {liveTraffic ? <UrlTile urlTemplate={trafficService.tileUrlTemplate} zIndex={2} maximumZ={19} /> : null}
        <Marker coordinate={center} anchor={{ x: 0.5, y: 0.5 }}>
          <View style={[styles.me, { borderColor: '#fff', backgroundColor: c.primary }]} />
        </Marker>
        {reports.slice(0, 20).map((r) => (
          <Marker key={r.id} coordinate={r} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.pin, { backgroundColor: categoryMeta[r.category].color }]}>
              <Ionicons name={categoryMeta[r.category].icon} size={11} color="#fff" />
            </View>
          </Marker>
        ))}
      </MapView>
      <View style={[styles.badge, { backgroundColor: c.overlay }]}>
        <Ionicons name="expand" size={13} color="#fff" />
        <Text style={styles.badgeText}>Ouvrir la carte</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1 },
  me: { width: 16, height: 16, borderRadius: 8, borderWidth: 3 },
  pin: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  badge: {
    position: 'absolute',
    right: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
  },
  badgeText: { color: '#fff', fontFamily: fonts.semibold, fontSize: 12, marginLeft: 5 },
});

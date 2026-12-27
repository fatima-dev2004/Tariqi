import React, { useState } from 'react';
import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MapView, { Polyline } from '../components/PlatformMap';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Card } from '../components/Card';
import { Pill } from '../components/SeverityBadge';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { AppButton } from '../components/AppButton';
import { darkMapStyle } from '../components/mapStyle';
import { radius, spacing, typography, useTheme } from '../theme';
import { usePagedList } from '../hooks/usePagedList';
import { routeService } from '../services/routeService';
import { useTripStore } from '../store/tripStore';
import { formatDateTime, formatDistance, formatDuration } from '../utils/format';
import { modeMeta } from '../utils/labels';
import { regionFor } from '../utils/geo';
import type { MainStackParamList } from '../navigation/types';
import type { LatLng, Trip } from '../types';

const STATUS = { EN_COURS: { label: 'En cours', color: '#8B5CF6' }, TERMINE: { label: 'Terminé', color: '#36D9FF' }, ANNULE: { label: 'Interrompu', color: '#FFAA00' } };

/** Historique paginé des trajets, avec tracé GPS enregistré. */
export function TripHistoryScreen({ navigation }: NativeStackScreenProps<MainStackParamList, 'TripHistory'>) {
  const c = useTheme();
  const list = usePagedList<Trip>((page) => routeService.trips(page));
  const [expanded, setExpanded] = useState<number | null>(null);
  const [tracks, setTracks] = useState<Record<number, LatLng[] | 'loading' | 'error'>>({});
  const setDestination = useTripStore((s) => s.setDestination);

  const toggle = (t: Trip) => {
    setExpanded((id) => (id === t.id ? null : t.id));
    if (!tracks[t.id]) {
      setTracks((m) => ({ ...m, [t.id]: 'loading' }));
      routeService.track(t.id).then((pts) => setTracks((m) => ({ ...m, [t.id]: pts }))).catch(() => setTracks((m) => ({ ...m, [t.id]: 'error' })));
    }
  };

  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader title="Historique des trajets" />
      {list.loading ? (
        <LoadingView message="Chargement de vos trajets…" />
      ) : list.error && list.items.length === 0 ? (
        <ErrorView error={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={(t) => String(t.id)}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={c.accent} />}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={<EmptyState icon="car-outline" title="Aucun trajet" message="Vos trajets guidés apparaîtront ici."
            actionLabel="Planifier un trajet" onAction={() => navigation.navigate('Search', { target: 'destination' })} />}
          ListFooterComponent={list.loadingMore ? <ActivityIndicator color={c.accent} style={{ margin: spacing.lg }} /> : undefined}
          renderItem={({ item }) => {
            const track = tracks[item.id];
            const line = Array.isArray(track) && track.length > 1 ? track : null;
            return (
              <Card onPress={() => toggle(item)} style={{ marginBottom: spacing.md }} accessibilityLabel={`Trajet vers ${item.destinationLabel}`}>
                <View style={styles.row}>
                  <Ionicons name={modeMeta[item.mode].icon} size={22} color={c.primary} />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={[typography.bodyMedium, { color: c.text }]} numberOfLines={1}>{item.originLabel} → {item.destinationLabel}</Text>
                    <Text style={[typography.small, { color: c.textSecondary }]}>
                      {formatDateTime(item.startedAt)} • {formatDistance(item.travelledMeters || item.distanceMeters)} • {formatDuration(item.plannedDurationSeconds)}
                    </Text>
                  </View>
                  <Pill label={STATUS[item.status].label} color={STATUS[item.status].color} />
                </View>
                {expanded === item.id ? (
                  <View style={{ marginTop: spacing.md }}>
                    {track === 'loading' ? <ActivityIndicator color={c.accent} /> : line ? (
                      <View style={[styles.map, { borderColor: c.border }]}>
                        <MapView style={StyleSheet.absoluteFill} initialRegion={regionFor(line)} scrollEnabled={false} zoomEnabled={false}
                          customMapStyle={c.mode === 'dark' ? darkMapStyle : []} userInterfaceStyle={c.mode} liteMode>
                          <Polyline coordinates={line} strokeColor={c.accent} strokeWidth={5} />
                        </MapView>
                      </View>
                    ) : (
                      <Text style={[typography.small, { color: c.textSecondary }]}>
                        {track === 'error' ? 'Tracé indisponible.' : 'Aucune position GPS enregistrée pour ce trajet.'}
                      </Text>
                    )}
                    <AppButton title="Refaire ce trajet" icon="refresh" size="md" variant="secondary" style={{ marginTop: spacing.md }}
                      onPress={() => {
                        setDestination({ label: item.destinationLabel, latitude: item.destinationLat, longitude: item.destinationLng });
                        navigation.navigate('Route', { autoPlan: true });
                      }} />
                  </View>
                ) : null}
              </Card>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  map: { height: 150, borderRadius: radius.md, overflow: 'hidden', borderWidth: 1 },
});

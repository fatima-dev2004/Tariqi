import React from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Card } from '../components/Card';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { StatusBanner } from '../components/StatusBanner';
import { fonts, spacing, typography, useTheme } from '../theme';
import { useAsync } from '../hooks/useAsync';
import { trafficService } from '../services/trafficService';
import { useLocationStore } from '../store/locationStore';
import { useTripStore } from '../store/tripStore';
import { formatDistance } from '../utils/format';
import { DEFAULT_CITY } from '../utils/config';
import type { MainStackParamList } from '../navigation/types';

const FEE: Record<string, string> = { yes: 'Payant', no: 'Gratuit' };

/** Parkings à proximité (OpenStreetMap). La disponibilité en temps réel n'est pas inventée. */
export function ParkingScreen({ navigation, route }: NativeStackScreenProps<MainStackParamList, 'Parkings'>) {
  const c = useTheme();
  const position = useLocationStore((s) => s.position);
  const setDestination = useTripStore((s) => s.setDestination);
  const center = route.params?.latitude && route.params?.longitude
    ? { latitude: route.params.latitude, longitude: route.params.longitude }
    : position ?? DEFAULT_CITY;
  const list = useAsync(() => trafficService.parkings(center.latitude, center.longitude, 2000), [center.latitude.toFixed(3), center.longitude.toFixed(3)]);

  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader title="Parkings" subtitle={route.params?.label ? `Autour de ${route.params.label}` : position ? 'Autour de vous (2 km)' : `Centre de ${DEFAULT_CITY.name}`} />
      {list.loading && !list.data ? (
        <LoadingView message="Recherche des parkings…" />
      ) : list.error && !list.data ? (
        <ErrorView error={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
          data={list.data?.parkings ?? []}
          keyExtractor={(p) => p.id}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={() => { list.refresh(); }} tintColor={c.accent} />}
          ListHeaderComponent={list.data ? <StatusBanner tone="info" message={list.data.note} /> : undefined}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={<EmptyState icon="car-outline" title="Aucun parking trouvé" message="Aucun parking public référencé dans ce rayon." />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: spacing.md }} onPress={() => {
              setDestination({ label: item.name, latitude: item.latitude, longitude: item.longitude });
              navigation.navigate('Route', { autoPlan: true });
            }} accessibilityLabel={`${item.name}, à ${formatDistance(item.distanceMeters)}`}>
              <View style={styles.row}>
                <View style={[styles.p, { backgroundColor: c.primary }]}><Text style={styles.pText}>P</Text></View>
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.bodyMedium, { color: c.text }]} numberOfLines={1}>{item.name}</Text>
                  <Text style={[typography.small, { color: c.textSecondary }]}>
                    {[formatDistance(item.distanceMeters), item.capacity ? `${item.capacity} places` : null,
                      item.fee ? FEE[item.fee] ?? item.fee : null, item.parkingType === 'underground' ? 'Souterrain' : item.parkingType === 'multi-storey' ? 'À étages' : null]
                      .filter(Boolean).join(' • ')}
                  </Text>
                </View>
                <Ionicons name="navigate-circle" size={28} color={c.accent} />
              </View>
            </Card>
          )}
        />
      )}
      <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center', paddingBottom: spacing.md }]}>Données © contributeurs OpenStreetMap</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  p: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  pText: { color: '#fff', fontFamily: fonts.extrabold, fontSize: 18 },
});

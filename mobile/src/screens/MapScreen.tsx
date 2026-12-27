import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Keyboard, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import MapView, { Marker, UrlTile, type Region } from '../components/PlatformMap';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { darkMapStyle } from '../components/mapStyle';
import { ChipRow } from '../components/Chip';
import { StatusBanner } from '../components/StatusBanner';
import { SeverityBadge } from '../components/SeverityBadge';
import { fonts, radius, shadow, spacing, trafficColors, typography, useTheme } from '../theme';
import { useLocationStore } from '../store/locationStore';
import { useTripStore } from '../store/tripStore';
import { reportService } from '../services/reportService';
import { trafficService } from '../services/trafficService';
import { realtime } from '../services/realtime';
import { useDebounce } from '../hooks/useDebounce';
import { categoryMeta } from '../utils/labels';
import { formatDistance, formatRelative } from '../utils/format';
import { toAppError } from '../utils/errors';
import { DEFAULT_CITY } from '../utils/config';
import { haversine } from '../utils/geo';
import type { MainStackParamList, TabParamList } from '../navigation/types';
import type { Parking, Place, Report, ReportCategory } from '../types';

type Filter = 'ALL' | ReportCategory | 'PARKING';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'ALL', label: 'Tous' },
  { value: 'ACCIDENT', label: 'Accidents' },
  { value: 'EMBOUTEILLAGE', label: 'Bouchons' },
  { value: 'TRAVAUX', label: 'Travaux' },
  { value: 'ROUTE_BLOQUEE', label: 'Routes bloquées' },
  { value: 'DANGER', label: 'Dangers' },
  { value: 'AUTRE', label: 'Autres' },
  { value: 'PARKING', label: 'Parkings' },
];

/** Écran 6 — Carte interactive du trafic : géolocalisation, incidents, filtres, recherche, trafic coloré. */
export function MapScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const route = useRoute<RouteProp<TabParamList, 'Map'>>();
  const mapRef = useRef<MapView>(null);
  const position = useLocationStore((s) => s.position);
  const setDestination = useTripStore((s) => s.setDestination);

  const [region, setRegion] = useState<Region>({
    ...(position ?? DEFAULT_CITY),
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  });
  const debouncedRegion = useDebounce(region, 600);
  const [reports, setReports] = useState<Report[]>([]);
  const [parkings, setParkings] = useState<Parking[]>([]);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [showFilters, setShowFilters] = useState(false);
  const [selected, setSelected] = useState<Report | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [liveTraffic, setLiveTraffic] = useState<boolean | null>(null);
  const [query, setQuery] = useState('');
  const debouncedQuery = useDebounce(query, 450);
  const [results, setResults] = useState<Place[]>([]);
  const [searching, setSearching] = useState(false);
  const [pickedPlace, setPickedPlace] = useState<Place | null>(null);

  useEffect(() => {
    trafficService.integrations().then((i) => setLiveTraffic(i.integrations.liveTraffic.configured)).catch(() => setLiveTraffic(false));
  }, []);

  const load = useCallback(async (r: Region, f: Filter) => {
    const radius = Math.min(50000, Math.max(1000, (Math.max(r.latitudeDelta, r.longitudeDelta) * 111000) / 1.6));
    setLoading(true);
    try {
      if (f === 'PARKING') {
        const res = await trafficService.parkings(r.latitude, r.longitude, Math.min(radius, 5000));
        setParkings(res.parkings);
      } else {
        setReports(await reportService.nearby(r.latitude, r.longitude, radius, f === 'ALL' ? undefined : f));
      }
      setError(null);
    } catch (e) {
      setError(toAppError(e).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(debouncedRegion, filter);
  }, [debouncedRegion, filter, load]);

  // Mises à jour en direct des signalements
  useEffect(
    () =>
      realtime.subscribe((e) => {
        if ((e.type === 'REPORT_CREATED' || e.type === 'REPORT_UPDATED') && filter !== 'PARKING') {
          const r = e.payload as Report;
          setReports((prev) => {
            const others = prev.filter((p) => p.id !== r.id);
            const active = ['EN_ATTENTE', 'VALIDE', 'EN_COURS'].includes(r.status);
            return active && (filter === 'ALL' || filter === r.category) ? [r, ...others] : others;
          });
        }
      }),
    [filter],
  );

  // Centrage demandé depuis un autre écran
  useEffect(() => {
    const f = route.params?.focus;
    if (f) {
      mapRef.current?.animateToRegion({ latitude: f.latitude, longitude: f.longitude, latitudeDelta: 0.015, longitudeDelta: 0.015 }, 600);
      if (f.reportId) reportService.get(f.reportId).then(setSelected).catch(() => undefined);
    }
  }, [route.params?.focus]);

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setSearching(true);
    trafficService
      .searchPlaces(debouncedQuery, position?.latitude, position?.longitude)
      .then((r) => !cancelled && setResults(r.slice(0, 6)))
      .catch((e) => !cancelled && setError(toAppError(e).message))
      .finally(() => !cancelled && setSearching(false));
    return () => {
      cancelled = true;
    };
  }, [debouncedQuery, position?.latitude, position?.longitude]);

  const locate = () => {
    const p = position ?? DEFAULT_CITY;
    mapRef.current?.animateToRegion({ ...p, latitudeDelta: 0.02, longitudeDelta: 0.02 }, 500);
  };

  const pickPlace = (p: Place) => {
    Keyboard.dismiss();
    setResults([]);
    setQuery(p.name);
    setPickedPlace(p);
    setSelected(null);
    mapRef.current?.animateToRegion({ latitude: p.latitude, longitude: p.longitude, latitudeDelta: 0.015, longitudeDelta: 0.015 }, 600);
  };

  const goTo = (label: string, lat: number, lng: number) => {
    setDestination({ label, latitude: lat, longitude: lng });
    navigation.navigate('Route', { autoPlan: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={region}
        onRegionChangeComplete={setRegion}
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        customMapStyle={c.mode === 'dark' ? darkMapStyle : []}
        userInterfaceStyle={c.mode}
        onPress={() => {
          setSelected(null);
          Keyboard.dismiss();
        }}
      >
        {liveTraffic ? <UrlTile urlTemplate={trafficService.tileUrlTemplate} zIndex={2} maximumZ={19} tileSize={256} /> : null}
        {filter !== 'PARKING' &&
          reports.map((r) => (
            <Marker key={`r${r.id}`} coordinate={r} onPress={() => setSelected(r)} tracksViewChanges={false}
              accessibilityLabel={`${categoryMeta[r.category].label}${r.address ? `, ${r.address}` : ''}`}>
              <View style={[styles.pin, { backgroundColor: categoryMeta[r.category].color }]}>
                <Ionicons name={categoryMeta[r.category].icon} size={16} color="#fff" />
              </View>
            </Marker>
          ))}
        {filter === 'PARKING' &&
          parkings.map((p) => (
            <Marker key={p.id} coordinate={p} tracksViewChanges={false} title={p.name}
              description={`${formatDistance(p.distanceMeters)}${p.capacity ? ` • ${p.capacity} places` : ''}`}
              onCalloutPress={() => goTo(p.name, p.latitude, p.longitude)}>
              <View style={[styles.pin, { backgroundColor: c.primary }]}>
                <Text style={styles.parkingP}>P</Text>
              </View>
            </Marker>
          ))}
        {pickedPlace ? <Marker coordinate={pickedPlace} pinColor={c.accent} title={pickedPlace.name} /> : null}
      </MapView>

      <SafeAreaView edges={['top']} style={styles.topArea} pointerEvents="box-none">
        <View style={styles.topBar}>
          <Pressable onPress={locate} style={[styles.round, { backgroundColor: c.surfaceElevated }, shadow(6)]}
            accessibilityRole="button" accessibilityLabel="Centrer sur ma position">
            <Ionicons name="navigate" size={20} color={c.primary} />
          </Pressable>
          <View style={[styles.searchBox, { backgroundColor: c.surfaceElevated, borderColor: c.border }, shadow(6)]}>
            <Ionicons name="search" size={18} color={c.textSecondary} />
            <TextInput
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                if (!t) setPickedPlace(null);
              }}
              placeholder="Rechercher un lieu…"
              placeholderTextColor={c.textSecondary}
              style={[styles.searchInput, { color: c.text }]}
              returnKeyType="search"
              accessibilityLabel="Rechercher un lieu"
            />
            {searching ? <ActivityIndicator size="small" color={c.accent} /> : null}
          </View>
          <Pressable
            onPress={() => setShowFilters((v) => !v)}
            style={[styles.round, { backgroundColor: showFilters ? c.primary : c.surfaceElevated }, shadow(6)]}
            accessibilityRole="button"
            accessibilityLabel="Filtres par catégorie"
            accessibilityState={{ expanded: showFilters }}
          >
            <Ionicons name="options" size={20} color={showFilters ? '#fff' : c.text} />
          </Pressable>
        </View>
        {results.length > 0 ? (
          <View style={[styles.results, { backgroundColor: c.surfaceElevated, borderColor: c.border }, shadow(8)]}>
            <FlatList
              data={results}
              keyExtractor={(p) => p.id}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => (
                <Pressable onPress={() => pickPlace(item)} style={styles.resultRow} accessibilityRole="button">
                  <Ionicons name="location-outline" size={18} color={c.accent} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={[typography.bodyMedium, { color: c.text }]} numberOfLines={1}>{item.name}</Text>
                    <Text style={[typography.caption, { color: c.textSecondary }]} numberOfLines={1}>{item.address}</Text>
                  </View>
                  {item.distanceMeters != null ? (
                    <Text style={[typography.caption, { color: c.textSecondary }]}>{formatDistance(item.distanceMeters)}</Text>
                  ) : null}
                </Pressable>
              )}
            />
          </View>
        ) : null}
        {showFilters ? (
          <View style={{ paddingHorizontal: spacing.lg, marginTop: spacing.sm }}>
            <ChipRow options={FILTERS} value={filter} onChange={(f) => { setFilter(f); setSelected(null); }} />
          </View>
        ) : null}
        <View style={{ paddingHorizontal: spacing.lg }}>
          {liveTraffic === false ? (
            <StatusBanner tone="info" message="Trafic temps réel non configuré : la carte affiche les signalements communautaires." />
          ) : null}
          {error ? <StatusBanner tone="danger" message={error} /> : null}
        </View>
      </SafeAreaView>

      {loading ? (
        <View style={[styles.loadingPill, { backgroundColor: c.overlay }]}>
          <ActivityIndicator size="small" color="#fff" />
          <Text style={styles.loadingText}>Mise à jour…</Text>
        </View>
      ) : null}

      {/* Panneau inférieur : incident sélectionné, lieu recherché, légende */}
      <View style={[styles.sheet, { backgroundColor: c.surfaceElevated, borderColor: c.border, bottom: Math.max(104, insets.bottom + 80) }, shadow(12)]}>
        {selected ? (
          <Pressable
            onPress={() => navigation.navigate('IncidentDetail', { reportId: selected.id })}
            style={styles.selectedRow}
            accessibilityRole="button"
            accessibilityLabel={`Détails : ${selected.categoryLabel}`}
          >
            <View style={[styles.selIcon, { backgroundColor: categoryMeta[selected.category].color }]}>
              <Ionicons name={categoryMeta[selected.category].icon} size={20} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={[typography.h3, { color: c.text }]}>{selected.categoryLabel} signalé</Text>
              <Text style={[typography.small, { color: c.textSecondary }]} numberOfLines={1}>
                {formatRelative(selected.createdAt)}
                {selected.address ? ` • ${selected.address}` : ''}
                {position ? ` • ${formatDistance(haversine(position, selected))}` : ''}
              </Text>
              <View style={{ marginTop: 4 }}><SeverityBadge severity={selected.severity} /></View>
            </View>
            <Ionicons name="chevron-forward" size={20} color={c.textSecondary} />
          </Pressable>
        ) : pickedPlace ? (
          <View style={styles.selectedRow}>
            <View style={[styles.selIcon, { backgroundColor: c.accent }]}>
              <Ionicons name="location" size={20} color="#fff" />
            </View>
            <View style={{ flex: 1, marginLeft: spacing.md }}>
              <Text style={[typography.h3, { color: c.text }]} numberOfLines={1}>{pickedPlace.name}</Text>
              <Text style={[typography.small, { color: c.textSecondary }]} numberOfLines={1}>{pickedPlace.address}</Text>
            </View>
            <Pressable onPress={() => goTo(pickedPlace.name, pickedPlace.latitude, pickedPlace.longitude)}
              style={[styles.goBtn, { backgroundColor: c.primary }]} accessibilityRole="button" accessibilityLabel="Itinéraire vers ce lieu">
              <Ionicons name="navigate" size={18} color="#fff" />
            </Pressable>
          </View>
        ) : (
          <Text style={[typography.small, { color: c.textSecondary, marginBottom: 6 }]}>
            {filter === 'PARKING'
              ? `${parkings.length} parking(s) OpenStreetMap — disponibilité en temps réel inconnue`
              : `${reports.length} signalement(s) actif(s) dans cette zone`}
          </Text>
        )}
        <View style={[styles.legend, { borderTopColor: c.border }]} accessibilityLabel="Légende : vert fluide, orange dense, rouge bloqué">
          {(['FLUIDE', 'DENSE', 'BLOQUE'] as const).map((l) => (
            <View key={l} style={styles.legendItem}>
              <View style={[styles.legendDot, { backgroundColor: trafficColors[l] }]} />
              <Text style={[styles.legendText, { color: c.text }]}>
                {l === 'FLUIDE' ? 'Fluide' : l === 'DENSE' ? 'Dense' : 'Bloqué'}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  topArea: { position: 'absolute', top: 0, left: 0, right: 0 },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.lg, paddingTop: spacing.sm, gap: spacing.sm },
  round: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  searchBox: { flex: 1, flexDirection: 'row', alignItems: 'center', height: 46, borderRadius: 23, paddingHorizontal: 14, borderWidth: 1 },
  searchInput: { flex: 1, marginLeft: 8, fontFamily: fonts.medium, fontSize: 14 },
  results: { marginHorizontal: spacing.lg, marginTop: spacing.sm, borderRadius: radius.md, maxHeight: 260, borderWidth: 1 },
  resultRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 12 },
  pin: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 2.5, borderColor: '#fff' },
  parkingP: { color: '#fff', fontFamily: fonts.extrabold, fontSize: 15 },
  loadingPill: { position: 'absolute', alignSelf: 'center', top: '45%', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 16 },
  loadingText: { color: '#fff', marginLeft: 8, fontFamily: fonts.medium, fontSize: 13 },
  sheet: { position: 'absolute', left: spacing.lg, right: spacing.lg, bottom: 104, borderRadius: radius.xl, padding: spacing.lg, borderWidth: 1 },
  selectedRow: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  selIcon: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
  goBtn: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  legend: { flexDirection: 'row', justifyContent: 'space-around', borderTopWidth: 1, paddingTop: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  legendDot: { width: 12, height: 12, borderRadius: 6, marginRight: 6 },
  legendText: { fontFamily: fonts.medium, fontSize: 13 },
});

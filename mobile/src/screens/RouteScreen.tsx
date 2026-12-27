import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MapView, { Marker, Polyline } from '../components/PlatformMap';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Card } from '../components/Card';
import { AppButton } from '../components/AppButton';
import { ChipRow } from '../components/Chip';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { StatusBanner } from '../components/StatusBanner';
import { Sparkline } from '../components/Sparkline';
import { darkMapStyle } from '../components/mapStyle';
import { radius, spacing, trafficColors, typography, useTheme } from '../theme';
import { useTripStore } from '../store/tripStore';
import { useLocationStore } from '../store/locationStore';
import { routeService } from '../services/routeService';
import { trafficService } from '../services/trafficService';
import { userService } from '../services/userService';
import { formatDistance, formatDuration } from '../utils/format';
import { modeMeta, type IconName } from '../utils/labels';
import { regionFor } from '../utils/geo';
import { toAppError, type AppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { NamedPoint, RouteKind, RouteOption, RoutePlan, TravelMode } from '../types';

const KIND_META: Record<RouteKind, { icon: IconName; colorKey: 'accent' | 'warning' | 'success' }> = {
  RAPIDE: { icon: 'flash', colorKey: 'accent' },
  EQUILIBRE: { icon: 'git-compare', colorKey: 'warning' },
  RECOMMANDE: { icon: 'shield-checkmark', colorKey: 'success' },
};

const LEVEL_TEXT = { FLUIDE: 'Trafic fluide', DENSE: 'Trafic dense', BLOQUE: 'Trafic bloqué' } as const;

/** Écran 7 — Planificateur : départ, destination, mode, comparaison de trois itinéraires calculés. */
export function RouteScreen({ navigation, route }: NativeStackScreenProps<MainStackParamList, 'Route'>) {
  const c = useTheme();
  const { height: windowHeight } = useWindowDimensions();
  const { origin, destination, mode, setOrigin, setDestination, setMode, select } = useTripStore();
  const position = useLocationStore((s) => s.position);
  const [plan, setPlan] = useState<RoutePlan | null>(null);
  const [selectedKind, setSelectedKind] = useState<RouteKind>('RAPIDE');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<AppError | null>(null);
  const [starting, setStarting] = useState(false);
  const [favMsg, setFavMsg] = useState<string | null>(null);
  const mapRef = useRef<MapView>(null);

  const effectiveOrigin: NamedPoint | null = origin ?? (position ? { label: 'Ma position', ...position } : null);

  const compute = useCallback(async () => {
    if (!effectiveOrigin || !destination) return;
    setLoading(true);
    setError(null);
    try {
      const p = await routeService.plan(effectiveOrigin, destination, mode);
      setPlan(p);
      setSelectedKind('RAPIDE');
    } catch (e) {
      setPlan(null);
      setError(toAppError(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveOrigin?.latitude, effectiveOrigin?.longitude, destination?.latitude, destination?.longitude, mode]);

  useEffect(() => {
    if (route.params?.autoPlan !== false) compute();
  }, [compute, route.params?.autoPlan]);

  const selected = useMemo(() => plan?.options.find((o) => o.kind === selectedKind) ?? null, [plan, selectedKind]);

  useEffect(() => {
    if (selected && selected.geometry.length > 1) {
      setTimeout(() => mapRef.current?.animateToRegion(regionFor(selected.geometry), 400), 50);
    }
  }, [selected]);

  const swap = () => {
    if (!destination) return;
    const from = effectiveOrigin;
    setOrigin(destination);
    setDestination(from);
  };

  const start = async () => {
    if (!selected || !effectiveOrigin || !destination) return;
    setStarting(true);
    try {
      let originLabel = effectiveOrigin.label;
      if (originLabel === 'Ma position') {
        originLabel = await trafficService.reverse(effectiveOrigin.latitude, effectiveOrigin.longitude)
          .then((p) => p.name).catch(() => 'Ma position');
      }
      select(selected);
      setOrigin({ ...effectiveOrigin, label: originLabel });
      navigation.navigate('Navigation');
    } finally {
      setStarting(false);
    }
  };

  const saveFavorite = async () => {
    if (!destination) return;
    try {
      await userService.addFavorite({ label: destination.label.slice(0, 80), address: destination.label, icon: 'star',
        latitude: destination.latitude, longitude: destination.longitude });
      setFavMsg('Ajouté à vos lieux favoris.');
    } catch (e) {
      setFavMsg(toAppError(e).message);
    }
  };

  return (
    <ScreenContainer scroll edges={['top']}>
      <ScreenHeader title="Choisir un itinéraire" right={destination ? (
        <Pressable onPress={saveFavorite} hitSlop={10} accessibilityRole="button" accessibilityLabel="Ajouter la destination aux favoris">
          <Ionicons name="star-outline" size={22} color={c.warning} />
        </Pressable>
      ) : undefined} />

      {/* Départ / destination */}
      <View style={styles.endpointsRow}>
        <Card style={{ flex: 1, padding: 0 }}>
          <Endpoint icon="navigate" color={c.primary} label={effectiveOrigin?.label ?? 'Position en cours de détection…'}
            onPress={() => navigation.navigate('Search', { target: 'origin' })} />
          <View style={{ height: 1, backgroundColor: c.border, marginLeft: 52 }} />
          <Endpoint icon="location" color={c.danger} label={destination?.label ?? 'Choisir une destination'}
            onPress={() => navigation.navigate('Search', { target: 'destination' })} />
        </Card>
        <Pressable onPress={swap} style={styles.swap} accessibilityRole="button" accessibilityLabel="Inverser départ et destination">
          <Ionicons name="swap-vertical" size={24} color={c.text} />
        </Pressable>
      </View>

      <View style={{ marginTop: spacing.md }}>
        <ChipRow<TravelMode>
          options={(['CAR', 'FOOT', 'BIKE'] as TravelMode[]).map((m) => ({ value: m, label: modeMeta[m].label, icon: modeMeta[m].icon }))}
          value={mode}
          onChange={setMode}
        />
      </View>
      {favMsg ? <StatusBanner tone="success" message={favMsg} /> : null}

      {!destination ? (
        <EmptyState icon="flag-outline" title="Où allez-vous ?" message="Choisissez une destination pour comparer les itinéraires."
          actionLabel="Choisir une destination" onAction={() => navigation.navigate('Search', { target: 'destination' })} />
      ) : !effectiveOrigin ? (
        <LoadingView compact message="Détection de votre position…" />
      ) : loading ? (
        <LoadingView compact message="Calcul des itinéraires…" />
      ) : error ? (
        <ErrorView error={error} onRetry={compute} />
      ) : plan && selected ? (
        <>
          <View style={[styles.mapWrap, { borderColor: c.border, height: Math.round(Math.min(250, Math.max(170, windowHeight * 0.25))) }]}>
            <MapView ref={mapRef} style={StyleSheet.absoluteFill} initialRegion={regionFor(selected.geometry)}
              customMapStyle={c.mode === 'dark' ? darkMapStyle : []} userInterfaceStyle={c.mode} toolbarEnabled={false}>
              {plan.options
                .filter((o, i, arr) => arr.findIndex((x) => x.routeIndex === o.routeIndex) === i && o.routeIndex !== selected.routeIndex)
                .map((o) => <Polyline key={o.kind} coordinates={o.geometry} strokeColor="rgba(169,189,210,0.6)" strokeWidth={4} />)}
              <Polyline coordinates={selected.geometry} strokeColor={c[KIND_META[selected.kind].colorKey]} strokeWidth={6} />
              <Marker coordinate={effectiveOrigin} pinColor={c.primary} title="Départ" />
              <Marker coordinate={destination} title={destination.label} />
              {selected.incidents.map((i) => <Marker key={i.id} coordinate={i} pinColor={c.danger} />)}
            </MapView>
          </View>

          {plan.options.map((o) => (
            <RouteCard key={o.kind} option={o} selected={o.kind === selectedKind} onPress={() => setSelectedKind(o.kind)} />
          ))}
          <Text style={[typography.caption, { color: c.textSecondary, marginBottom: spacing.lg }]}>
            {plan.note} Source : {plan.provider}.
          </Text>
          <AppButton title="Démarrer" icon="navigate" onPress={start} loading={starting} />
        </>
      ) : null}
    </ScreenContainer>
  );
}

function Endpoint({ icon, color, label, onPress }: { icon: IconName; color: string; label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={styles.endpoint} accessibilityRole="button" accessibilityLabel={label}>
      <View style={[styles.endpointIcon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <Text style={[typography.bodyMedium, { color: c.text, flex: 1 }]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );
}

function RouteCard({ option, selected, onPress }: { option: RouteOption; selected: boolean; onPress: () => void }) {
  const c = useTheme();
  const meta = KIND_META[option.kind];
  const color = c[meta.colorKey];
  const duration = option.trafficDurationSeconds ?? option.durationSeconds;
  const trafficText = option.congestionLevel ? LEVEL_TEXT[option.congestionLevel] : 'Trafic temps réel indisponible';
  const third =
    option.kind === 'RECOMMANDE'
      ? `Sécurité ${option.safetyScore}/100`
      : option.kind === 'EQUILIBRE' && option.congestionLevel
        ? `Congestion : ${LEVEL_TEXT[option.congestionLevel].replace('Trafic ', '')}`
        : trafficText;
  return (
    <Card onPress={onPress} highlighted={selected} style={{ marginTop: spacing.md }}
      accessibilityLabel={`${option.label}, ${formatDuration(duration)}, ${formatDistance(option.distanceMeters)}`}>
      <View style={styles.cardTop}>
        <Ionicons name={meta.icon} size={20} color={color} />
        <Text style={[typography.h3, { color: c.text, marginLeft: 8, flex: 1 }]}>{option.label}</Text>
        <Ionicons name={selected ? 'checkmark-circle' : 'ellipse-outline'} size={24} color={selected ? c.accent : c.textSecondary} />
      </View>
      <View style={styles.cardBody}>
        <View style={{ flex: 1 }}>
          <Text style={[typography.metric, { color: c.text }]}>{formatDuration(duration)}</Text>
          <Text style={[typography.small, { color: c.textSecondary }]}>
            {formatDistance(option.distanceMeters)} • {third}
          </Text>
          {option.congestionLevel ? (
            <View style={[styles.levelBar, { backgroundColor: trafficColors[option.congestionLevel] }]} />
          ) : null}
        </View>
        <Sparkline values={option.speedProfileKmh} color={color} />
      </View>
      <Text style={[typography.caption, { color: c.textSecondary, marginTop: 8 }]}>
        {option.sameAsKind ? `Même tracé que l'option « ${option.sameAsKind === 'RAPIDE' ? 'Plus rapide' : 'Équilibré'} ». ` : ''}
        {option.conditions}
      </Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  endpointsRow: { flexDirection: 'row', alignItems: 'center' },
  endpoint: { flexDirection: 'row', alignItems: 'center', padding: 12 },
  endpointIcon: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  swap: { width: 44, alignItems: 'center' },
  mapWrap: { height: 190, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, marginTop: spacing.lg },
  cardTop: { flexDirection: 'row', alignItems: 'center' },
  cardBody: { flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 },
  levelBar: { height: 3, width: 48, borderRadius: 2, marginTop: 6 },
});


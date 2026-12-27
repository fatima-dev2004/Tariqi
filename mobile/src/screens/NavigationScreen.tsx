import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Alert as RNAlert, Modal, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MapView, { Marker, Polyline } from '../components/PlatformMap';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { darkMapStyle } from '../components/mapStyle';
import { AppButton } from '../components/AppButton';
import { EmptyState } from '../components/EmptyState';
import { StatusBanner } from '../components/StatusBanner';
import { fonts, radius, shadow, spacing, typography, useTheme } from '../theme';
import { useTripStore } from '../store/tripStore';
import { useLocationStore } from '../store/locationStore';
import { routeService, type PositionSample } from '../services/routeService';
import { reportService } from '../services/reportService';
import { formatArrival, formatDistance, formatDuration } from '../utils/format';
import { categoryMeta, maneuverIcon } from '../utils/labels';
import { polylineLength, regionFor, routeProgress } from '../utils/geo';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { ReportCategory } from '../types';

const OFF_ROUTE_M = 60;
const ARRIVAL_M = 30;

/** Écran 8 — Navigation GPS : suivi réel de la position, instructions, distance restante, ETA, recalcul. */
export function NavigationScreen({ navigation }: NativeStackScreenProps<MainStackParamList, 'Navigation'>) {
  const c = useTheme();
  const { width: windowWidth } = useWindowDimensions();
  const { option, origin, destination, mode, replaceOption } = useTripStore();
  const position = useLocationStore((s) => s.position);
  const heading = useLocationStore((s) => s.heading);
  const speed = useLocationStore((s) => s.speed);
  const mapRef = useRef<MapView>(null);
  const [tripId, setTripId] = useState<number | null>(null);
  const [tripError, setTripError] = useState<string | null>(null);
  const [follow, setFollow] = useState(true);
  const [arrived, setArrived] = useState(false);
  const [rerouting, setRerouting] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const offRouteCount = useRef(0);
  const buffer = useRef<PositionSample[]>([]);
  const lastFlush = useRef(Date.now());
  const tripIdRef = useRef<number | null>(null);

  const geometry = option?.geometry ?? [];
  const totalLength = useMemo(() => polylineLength(geometry), [geometry]);
  // Position de chaque manœuvre le long du tracé (calculée une fois par itinéraire)
  const stepsAlong = useMemo(
    () => (option?.steps ?? []).map((s) => ({ step: s, along: routeProgress(s, geometry).travelledMeters })),
    [option, geometry],
  );

  // Enregistrement du trajet côté serveur
  useEffect(() => {
    if (!option || !origin || !destination) return;
    routeService
      .startTrip({
        originLabel: origin.label, origin, destinationLabel: destination.label, destination, mode,
        routeKind: option.kind, distanceMeters: option.distanceMeters,
        plannedDurationSeconds: option.trafficDurationSeconds ?? option.durationSeconds,
      })
      .then((t) => {
        setTripId(t.id);
        tripIdRef.current = t.id;
      })
      .catch((e) => setTripError(`Trajet non enregistré dans l'historique : ${toAppError(e).message}`));
    return () => {
      flush(true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const flush = (force = false) => {
    const id = tripIdRef.current;
    if (!id || buffer.current.length === 0) return;
    if (!force && buffer.current.length < 10 && Date.now() - lastFlush.current < 30000) return;
    const batch = buffer.current.splice(0, buffer.current.length);
    lastFlush.current = Date.now();
    routeService.sendPositions(id, batch).catch(() => buffer.current.unshift(...batch.slice(-100)));
  };

  const progress = useMemo(() => (position && geometry.length > 1 ? routeProgress(position, geometry) : null), [position, geometry]);

  // Suivi : caméra, enregistrement, arrivée, hors-itinéraire
  useEffect(() => {
    if (!position || !option || arrived) return;
    if (follow) {
      mapRef.current?.animateCamera({ center: position, heading: heading ?? 0, pitch: 50, zoom: 17 }, { duration: 600 });
    }
    buffer.current.push({ latitude: position.latitude, longitude: position.longitude, speedMps: speed, heading, recordedAt: new Date().toISOString() });
    flush();

    if (progress && progress.remainingMeters < ARRIVAL_M) {
      setArrived(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      flush(true);
      if (tripIdRef.current) routeService.finishTrip(tripIdRef.current, 'TERMINE').catch(() => undefined);
      return;
    }
    if (progress && progress.offRouteMeters > OFF_ROUTE_M) offRouteCount.current += 1;
    else offRouteCount.current = 0;
    if (offRouteCount.current >= 3 && !rerouting && destination) {
      offRouteCount.current = 0;
      setRerouting(true);
      routeService
        .plan(position, destination, mode)
        .then((p) => {
          const same = p.options.find((o) => o.kind === option.kind) ?? p.options[0];
          if (same) replaceOption(same);
          setToast('Itinéraire recalculé');
        })
        .catch(() => setToast('Recalcul impossible pour le moment'))
        .finally(() => setRerouting(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [position]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!option || !destination) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, justifyContent: 'center' }}>
        <EmptyState icon="navigate-outline" title="Aucun itinéraire actif" message="Choisissez d'abord un itinéraire."
          actionLabel="Retour" onAction={() => navigation.goBack()} />
      </View>
    );
  }

  const travelled = progress?.travelledMeters ?? 0;
  const remaining = progress?.remainingMeters ?? totalLength;
  const totalDuration = option.trafficDurationSeconds ?? option.durationSeconds;
  const remainingSeconds = totalLength > 0 ? (totalDuration * remaining) / totalLength : totalDuration;
  const next = stepsAlong.find((s) => s.along > travelled + 5) ?? stepsAlong[stepsAlong.length - 1];
  const toNext = next ? Math.max(0, next.along - travelled) : remaining;

  const stop = () => {
    RNAlert.alert('Arrêter la navigation ?', 'Le trajet sera enregistré comme interrompu.', [
      { text: 'Continuer', style: 'cancel' },
      {
        text: 'Arrêter',
        style: 'destructive',
        onPress: async () => {
          flush(true);
          if (tripIdRef.current && !arrived) await routeService.finishTrip(tripIdRef.current, 'ANNULE').catch(() => undefined);
          navigation.goBack();
        },
      },
    ]);
  };

  const quickReport = async (category: ReportCategory) => {
    setQuickOpen(false);
    if (!position) {
      setToast('Position GPS indisponible');
      return;
    }
    try {
      await reportService.create({ category, latitude: position.latitude, longitude: position.longitude, description: 'Signalé pendant la navigation' });
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
      setToast('Merci ! Signalement envoyé.');
    } catch (e) {
      setToast(toAppError(e).message);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StatusBar style="light" />
      <MapView
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialRegion={regionFor(geometry)}
        customMapStyle={darkMapStyle}
        userInterfaceStyle="dark"
        showsCompass={false}
        toolbarEnabled={false}
        onPanDrag={() => setFollow(false)}
      >
        <Polyline coordinates={geometry} strokeColor={c.accent} strokeWidth={8} />
        {progress ? <Polyline coordinates={[...geometry.slice(0, progress.segmentIndex + 1), progress.snapped]} strokeColor="rgba(169,189,210,0.5)" strokeWidth={8} /> : null}
        <Marker coordinate={destination} title={destination.label} />
        {option.incidents.map((i) => (
          <Marker key={i.id} coordinate={i} anchor={{ x: 0.5, y: 0.5 }}>
            <View style={[styles.incident, { backgroundColor: categoryMeta[i.category].color }]}>
              <Ionicons name={categoryMeta[i.category].icon} size={12} color="#fff" />
            </View>
          </Marker>
        ))}
        {position ? (
          <Marker coordinate={position} anchor={{ x: 0.5, y: 0.5 }} flat rotation={heading ?? 0}>
            <View style={[styles.vehicle, { backgroundColor: c.primary }]} accessibilityLabel="Position du véhicule">
              <Ionicons name="navigate" size={26} color="#fff" />
            </View>
          </Marker>
        ) : null}
      </MapView>

      <SafeAreaView edges={['top']} style={styles.top} pointerEvents="box-none">
        <LinearGradient colors={[c.primary, c.primaryStrong]} style={[styles.instruction, shadow(10)]}>
          <Ionicons name={arrived ? 'flag' : maneuverIcon(next?.step.maneuverType ?? null, next?.step.modifier ?? null)} size={44} color="#fff" />
          <View style={{ flex: 1, marginLeft: spacing.md }} accessibilityLiveRegion="polite">
            <Text style={[styles.instructionText, { fontSize: windowWidth < 360 ? 18 : 21, lineHeight: windowWidth < 360 ? 23 : 26 }]} numberOfLines={2}>
              {arrived ? 'Vous êtes arrivé à destination' : next?.step.instruction ?? 'Suivez l’itinéraire'}
            </Text>
            {!arrived ? <Text style={styles.instructionDist}>dans {formatDistance(toNext)}</Text> : null}
          </View>
        </LinearGradient>
        <View style={{ paddingHorizontal: spacing.lg }}>
          {rerouting ? <StatusBanner tone="warning" icon="refresh" message="Vous avez quitté l'itinéraire : recalcul en cours…" /> : null}
          {tripError ? <StatusBanner tone="warning" message={tripError} /> : null}
          {!position ? <StatusBanner tone="info" icon="locate" message="Recherche du signal GPS…" /> : null}
        </View>
      </SafeAreaView>

      <View style={styles.sideButtons}>
        <Pressable onPress={() => setFollow(true)} style={[styles.side, { backgroundColor: c.surfaceElevated }]} accessibilityRole="button" accessibilityLabel="Recentrer">
          <Ionicons name="locate" size={22} color={follow ? c.accent : c.text} />
        </Pressable>
        <Pressable onPress={() => { setFollow(false); mapRef.current?.animateToRegion(regionFor(geometry), 500); }}
          style={[styles.side, { backgroundColor: c.surfaceElevated }]} accessibilityRole="button" accessibilityLabel="Vue d'ensemble">
          <Ionicons name="map" size={22} color={c.text} />
        </Pressable>
        <View style={[styles.speed, { borderColor: c.danger, backgroundColor: c.surfaceElevated }]} accessibilityLabel="Vitesse actuelle">
          <Text style={[styles.speedText, { color: c.text }]}>{speed != null && speed >= 0 ? Math.round(speed * 3.6) : '–'}</Text>
          <Text style={[styles.speedUnit, { color: c.textSecondary }]}>km/h</Text>
        </View>
      </View>

      {toast ? (
        <View style={[styles.toast, { backgroundColor: c.overlay }]}>
          <Text style={styles.toastText}>{toast}</Text>
        </View>
      ) : null}

      <SafeAreaView edges={['bottom']} style={[styles.bottom, { backgroundColor: c.surfaceElevated, borderColor: c.border }]}>
        {arrived ? (
          <AppButton title="Terminer" icon="checkmark-circle" onPress={() => navigation.goBack()} />
        ) : (
          <>
            <View style={styles.metrics}>
              <View style={styles.metric}>
                <Text style={[typography.metric, { color: c.text }]}>{formatDuration(remainingSeconds)}</Text>
                <Text style={[typography.small, { color: c.textSecondary }]}>{formatDistance(remaining)}</Text>
              </View>
              <View style={[styles.divider, { backgroundColor: c.border }]} />
              <View style={styles.metric}>
                <Text style={[typography.metric, { color: c.text }]}>{formatArrival(remainingSeconds)}</Text>
                <Text style={[typography.small, { color: c.textSecondary }]}>Arrivée</Text>
              </View>
              <Pressable onPress={stop} style={[styles.stop, { backgroundColor: `${c.danger}22` }]} accessibilityRole="button" accessibilityLabel="Arrêter la navigation">
                <Ionicons name="close" size={26} color={c.danger} />
              </Pressable>
            </View>
            <AppButton title="Signaler un danger" icon="warning" variant="ghost" onPress={() => setQuickOpen(true)} />
          </>
        )}
        {tripId ? <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center', marginTop: 6 }]}>Trajet n° {tripId} enregistré</Text> : null}
      </SafeAreaView>

      <Modal visible={quickOpen} transparent animationType="slide" onRequestClose={() => setQuickOpen(false)}>
        <Pressable style={[styles.modalBg, { backgroundColor: c.overlay }]} onPress={() => setQuickOpen(false)}>
          <View style={[styles.modal, { backgroundColor: c.surfaceElevated }]}>
            <Text style={[typography.h3, { color: c.text, marginBottom: spacing.md }]}>Signalement rapide à votre position</Text>
            <View style={styles.quickRow}>
              {(['DANGER', 'ACCIDENT', 'EMBOUTEILLAGE', 'ROUTE_BLOQUEE'] as ReportCategory[]).map((cat) => (
                <Pressable key={cat} onPress={() => quickReport(cat)} style={[styles.quick, { backgroundColor: `${categoryMeta[cat].color}22` }]}
                  accessibilityRole="button" accessibilityLabel={`Signaler : ${categoryMeta[cat].label}`}>
                  <Ionicons name={categoryMeta[cat].icon} size={26} color={categoryMeta[cat].color} />
                  <Text style={[typography.caption, { color: c.text, marginTop: 6, textAlign: 'center' }]}>{categoryMeta[cat].label}</Text>
                </Pressable>
              ))}
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 0, left: 0, right: 0 },
  instruction: { flexDirection: 'row', alignItems: 'center', margin: spacing.lg, padding: spacing.lg, borderRadius: radius.xl },
  instructionText: { color: '#fff', fontFamily: fonts.bold, fontSize: 21, lineHeight: 26 },
  instructionDist: { color: '#DDEBFF', fontFamily: fonts.semibold, fontSize: 16, marginTop: 2 },
  vehicle: { width: 46, height: 46, borderRadius: 23, borderWidth: 3, borderColor: '#fff', alignItems: 'center', justifyContent: 'center' },
  incident: { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#fff' },
  sideButtons: { position: 'absolute', right: spacing.lg, top: '38%', gap: spacing.md, alignItems: 'center' },
  side: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  speed: { width: 56, height: 56, borderRadius: 28, borderWidth: 4, alignItems: 'center', justifyContent: 'center' },
  speedText: { fontFamily: fonts.extrabold, fontSize: 18, color: '#081B33' },
  speedUnit: { fontFamily: fonts.medium, fontSize: 8, color: '#081B33', marginTop: -3 },
  toast: { position: 'absolute', alignSelf: 'center', bottom: 230, paddingHorizontal: 16, paddingVertical: 10, borderRadius: 14 },
  toastText: { color: '#fff', fontFamily: fonts.semibold },
  bottom: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: spacing.lg, borderWidth: 1 },
  metrics: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  metric: { flex: 1, alignItems: 'center' },
  divider: { width: 1, height: 44 },
  stop: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginLeft: spacing.sm },
  modalBg: { flex: 1, justifyContent: 'flex-end' },
  modal: { padding: spacing.xl, borderTopLeftRadius: 26, borderTopRightRadius: 26, paddingBottom: 40 },
  quickRow: { flexDirection: 'row', gap: spacing.sm },
  quick: { flex: 1, alignItems: 'center', paddingVertical: spacing.lg, borderRadius: radius.md },
});

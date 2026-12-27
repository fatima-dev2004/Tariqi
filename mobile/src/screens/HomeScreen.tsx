
import React, { useCallback, useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '../components/ScreenContainer';
import { Logo } from '../components/Logo';
import { Avatar } from '../components/Avatar';
import { MapPreview } from '../components/MapPreview';
import { TrafficCard } from '../components/TrafficCard';
import { IncidentCard } from '../components/IncidentCard';
import { SectionHeader } from '../components/SectionHeader';
import { StatusBanner } from '../components/StatusBanner';
import { LoadingView } from '../components/LoadingView';
import { EmptyState } from '../components/EmptyState';
import { ErrorView } from '../components/ErrorView';
import { Card } from '../components/Card';

import {
  fonts,
  radius,
  spacing,
  typography,
  useTheme,
} from '../theme';

import { useAuthStore } from '../store/authStore';
import { useLocationStore } from '../store/locationStore';
import { useAlertStore } from '../store/alertStore';

import { useAsync } from '../hooks/useAsync';

import { trafficService } from '../services/trafficService';
import { reportService } from '../services/reportService';
import { alertService } from '../services/alertService';
import { realtime } from '../services/realtime';

import { firstName, greeting } from '../utils/format';
import { alertTypeMeta, type IconName } from '../utils/labels';
import { severityMeta } from '../utils/labels';
import { DEFAULT_CITY } from '../utils/config';

import type { MainStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<MainStackParamList>;

/** Écran 5 — Tableau de bord : en-tête, recherche, carte, état du trafic, actions rapides, alertes. */
export function HomeScreen() {
  const c = useTheme();
  const { width } = useWindowDimensions();
  const navigation = useNavigation<Nav>();

  const user = useAuthStore((s) => s.user);

  const position = useLocationStore((s) => s.position);
  const permission = useLocationStore((s) => s.permission);

  const unread = useAlertStore((s) => s.unreadCount);
  const setUnread = useAlertStore((s) => s.setUnread);

  const center = position ?? DEFAULT_CITY;

  const roundedKey = `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}`;

  // Données de trafic communautaire selon la position actuelle.
  const summary = useAsync(
    () => trafficService.summary(),
    [roundedKey],
  );

  // La météo reste une fonctionnalité optionnelle.
  const weather = useAsync(
    () => trafficService.weather(center.latitude, center.longitude),
    [roundedKey],
  );

  // Signalements proches de la position actuelle.
  const reports = useAsync(
    () => reportService.nearby(center.latitude, center.longitude, 5000),
    [roundedKey],
  );

  // Alertes disponibles.
  const alerts = useAsync(async () => {
    const res = await alertService.list(
      center.latitude,
      center.longitude,
    );
    setUnread(res.unreadCount);
    return res;
  }, [roundedKey]);

  // Actualiser les données.
  const refreshAll = useCallback(() => {
    summary.refresh();
    weather.refresh();
    reports.refresh();
    alerts.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roundedKey]);

  // Actualisation en temps réel des signalements et alertes.
  useEffect(
    () =>
      realtime.subscribe((e) => {
        if (
          e.type === 'REPORT_CREATED' ||
          e.type === 'REPORT_UPDATED'
        ) {
          reports.refresh();
        }

        if (e.type === 'ALERT_CREATED') {
          alerts.refresh();
        }
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roundedKey],
  );

  // Actions rapides.
  const quickActions: {
    label: string;
    icon: IconName;
    color: string;
    onPress: () => void;
  }[] = [
    {
      label: 'Itinéraire',
      icon: 'navigate',
      color: c.primary,
      onPress: () =>
        navigation.navigate('Search', {
          target: 'destination',
        }),
    },
    {
      label: 'Signaler',
      icon: 'warning',
      color: c.warning,
      onPress: () =>
        navigation.navigate('Tabs', {
          screen: 'Report',
        }),
    },
    {
      label: 'Parkings',
      icon: 'car',
      color: c.accent,
      onPress: () => navigation.navigate('Parkings'),
    },
  ];

  const s = summary.data;

  return (
    <ScreenContainer
      scroll
      refreshing={summary.refreshing || reports.refreshing}
      onRefresh={refreshAll}
    >
      {/* En-tête */}
      <View style={styles.header}>
        <Logo size={42} />

        <View style={styles.headerRight}>
          <Pressable
            onPress={() => navigation.navigate('Alerts')}
            style={[
              styles.iconBtn,
              { backgroundColor: c.inputBackground },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Notifications, ${unread} non lues`}
          >
            <Ionicons
              name="notifications-outline"
              size={22}
              color={c.text}
            />

            {unread > 0 ? (
              <View
                style={[
                  styles.badge,
                  { backgroundColor: c.danger },
                ]}
              >
                <Text style={styles.badgeText}>
                  {unread > 9 ? '9+' : unread}
                </Text>
              </View>
            ) : null}
          </Pressable>

          <Pressable
            onPress={() =>
              navigation.navigate('Tabs', {
                screen: 'Profile',
              })
            }
            accessibilityRole="button"
            accessibilityLabel="Profil"
          >
            <Avatar
              name={user?.fullName ?? ''}
              uri={user?.avatarUrl}
              size={42}
            />
          </Pressable>
        </View>
      </View>

      {/* Salutation */}
      <Text
        style={[
          typography.display,
          { color: c.text, marginTop: spacing.lg },
        ]}
      >
        {greeting()} {firstName(user?.fullName ?? '')} 👋
      </Text>

      <Text
        style={[
          typography.bodyMedium,
          { color: c.textSecondary },
        ]}
      >
        Prêt(e) pour votre trajet ?
      </Text>

      {/* Recherche */}
      <Pressable
        onPress={() =>
          navigation.navigate('Search', {
            target: 'destination',
          })
        }
        style={[
          styles.search,
          {
            backgroundColor: c.inputBackground,
            borderColor: c.border,
          },
        ]}
        accessibilityRole="search"
        accessibilityLabel="Où souhaitez-vous aller ?"
      >
        <Ionicons
          name="search"
          size={20}
          color={c.textSecondary}
        />

        <Text
          style={[
            typography.bodyMedium,
            {
              color: c.textSecondary,
              flex: 1,
              marginLeft: 10,
            },
          ]}
        >
          Où souhaitez-vous aller ?
        </Text>

        <Ionicons
          name="arrow-forward-circle"
          size={24}
          color={c.primary}
        />
      </Pressable>

      {/* Permission de localisation */}
      {permission === 'denied' ? (
        <StatusBanner
          tone="warning"
          icon="location"
          message="Localisation refusée : la carte est centrée sur Casablanca. Activez-la dans les réglages."
        />
      ) : null}

      {/* Carte de mobilité */}
      <View style={{ marginTop: spacing.lg }}>
        <MapPreview
          center={center}
          reports={reports.data ?? []}
          liveTraffic={false}
          onPress={() =>
            navigation.navigate('Tabs', {
              screen: 'Map',
            })
          }
          height={Math.round(
            Math.min(210, Math.max(156, width * 0.43)),
          )}
        />

        {/* Météo */}
        {weather.data ? (
          <View
            style={[
              styles.weather,
              { backgroundColor: c.overlay },
            ]}
            accessibilityLabel={`Météo : ${weather.data.description}, ${Math.round(weather.data.temperature)} degrés`}
          >
            <Ionicons
              name={weather.data.icon as IconName}
              size={18}
              color={c.warning}
            />

            <Text style={styles.weatherTemp}>
              {Math.round(weather.data.temperature)}°C
            </Text>

            <Text style={styles.weatherCity}>
              {position ? 'Ma position' : DEFAULT_CITY.name}
            </Text>
          </View>
        ) : null}
      </View>

      {/* État du trafic */}
      <SectionHeader
        title="État du trafic"
        action="Carte"
        onAction={() =>
          navigation.navigate('Tabs', {
            screen: 'Map',
          })
        }
      />

      {summary.loading && !s ? (
        <LoadingView compact message="Analyse du trafic…" />
      ) : summary.error && !s ? (
        <ErrorView
          error={summary.error}
          onRetry={summary.reload}
        />
      ) : s ? (
        <>
          <View style={styles.row}>
            <TrafficCard
              level="FLUIDE"
              percent={s.fluidPercent}
            />

            <TrafficCard
              level="DENSE"
              percent={s.densePercent}
            />

            <TrafficCard
              level="BLOQUE"
              percent={s.blockedPercent}
            />
          </View>

          <Text
            style={[
              typography.caption,
              {
                color: c.textSecondary,
                marginTop: 8,
              },
            ]}
          >
            {s.note}
          </Text>
        </>
      ) : null}

      {/* Actions rapides */}
      <SectionHeader title="Actions rapides" />

      <View style={styles.row}>
        {quickActions.map((a) => (
          <Card
            key={a.label}
            onPress={a.onPress}
            style={styles.action}
            accessibilityLabel={a.label}
          >
            <View
              style={[
                styles.actionIcon,
                { backgroundColor: `${a.color}22` },
              ]}
            >
              <Ionicons
                name={a.icon}
                size={24}
                color={a.color}
              />
            </View>

            <Text
              style={[
                styles.actionLabel,
                { color: c.text },
              ]}
            >
              {a.label}
            </Text>
          </Card>
        ))}
      </View>

      {/* Dernières alertes */}
      <SectionHeader
        title="Dernières alertes"
        action="Voir tout"
        onAction={() => navigation.navigate('Alerts')}
      />

      {alerts.loading && !alerts.data ? (
        <LoadingView
          compact
          message="Chargement des alertes…"
        />
      ) : alerts.error && !alerts.data ? (
        <ErrorView
          error={alerts.error}
          onRetry={alerts.reload}
        />
      ) : alerts.data && alerts.data.alerts.length > 0 ? (
        alerts.data.alerts.slice(0, 3).map((a) => (
          <IncidentCard
            key={a.id}
            icon={alertTypeMeta[a.type].icon}
            color={severityMeta[a.severity].color}
            title={a.title}
            createdAt={a.createdAt}
            unread={!a.read}
            onPress={() => navigation.navigate('Alerts')}
          />
        ))
      ) : (
        <EmptyState
          icon="shield-checkmark-outline"
          title="Aucune alerte à proximité"
          message="Les alertes disponibles apparaîtront ici."
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.sm,
  },

  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },

  iconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },

  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },

  badgeText: {
    color: '#fff',
    fontFamily: fonts.bold,
    fontSize: 10,
  },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.lg,
    height: 54,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
    borderWidth: 1,
  },

  weather: {
    position: 'absolute',
    top: 10,
    right: 10,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    alignItems: 'center',
  },

  weatherTemp: {
    color: '#fff',
    fontFamily: fonts.bold,
    fontSize: 18,
    marginTop: 2,
  },

  weatherCity: {
    color: '#E2ECF7',
    fontFamily: fonts.medium,
    fontSize: 11,
  },

  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },

  action: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.sm,
  },

  actionIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionLabel: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    marginTop: spacing.sm,
  },
});

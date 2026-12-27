
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';

import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { ChipRow } from '../components/Chip';
import { IncidentCard } from '../components/IncidentCard';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { AppButton } from '../components/AppButton';

import { spacing, typography, useTheme } from '../theme';
import { useAsync } from '../hooks/useAsync';
import { alertService } from '../services/alertService';
import { realtime } from '../services/realtime';
import { useLocationStore } from '../store/locationStore';
import { useAlertStore } from '../store/alertStore';

import { alertTypeMeta, severityMeta } from '../utils/labels';
import { formatDateTime } from '../utils/format';
import { DEFAULT_CITY } from '../utils/config';

import type { MainStackParamList } from '../navigation/types';
import type { Alert, AlertType } from '../types';

type Filter = 'ALL' | 'UNREAD' | AlertType;

/** Écran des alertes : filtres, date, statut lu / non lu. */
export function AlertsScreen({
  navigation,
}: NativeStackScreenProps<MainStackParamList, 'Alerts'>) {
  const c = useTheme();

  const position = useLocationStore((s) => s.position) ?? DEFAULT_CITY;
  const setUnread = useAlertStore((s) => s.setUnread);

  const [filter, setFilter] = useState<Filter>('ALL');
  const [expanded, setExpanded] = useState<number | null>(null);

  const key = `${position.latitude.toFixed(2)},${position.longitude.toFixed(2)}`;

  const data = useAsync(async () => {
    const res = await alertService.list(position.latitude, position.longitude, { radius: 20000 });

    setUnread(res.unreadCount);
    return res;
  }, [key]);

  const refreshRef = useRef(data.refresh);
  refreshRef.current = data.refresh;

  useEffect(
    () =>
      realtime.subscribe((event) => {
        if (event.type === 'ALERT_CREATED') {
          refreshRef.current();
        }
      }),
    [],
  );

  const alerts = data.data?.alerts ?? [];

  const counts = useMemo(() => {
    const result: Record<string, number> = {
      UNREAD: alerts.filter((alert) => !alert.read).length,
    };

    alerts.forEach((alert) => {
      result[alert.type] = (result[alert.type] ?? 0) + 1;
    });

    return result;
  }, [alerts]);

  const visible = alerts.filter((alert) => {
    if (filter === 'ALL') return true;
    if (filter === 'UNREAD') return !alert.read;
    return alert.type === filter;
  });

  const update = (fn: (alert: Alert) => Alert) => {
    if (!data.data) return;

    const next = data.data.alerts.map(fn);
    const unread = next.filter((alert) => !alert.read).length;

    data.setData({
      alerts: next,
      unreadCount: unread,
    });

    setUnread(unread);
  };

  const open = (alert: Alert) => {
    setExpanded((current) =>
      current === alert.id ? null : alert.id,
    );

    if (!alert.read) {
      update((item) =>
        item.id === alert.id
          ? { ...item, read: true }
          : item,
      );

      alertService.markRead(alert.id).catch(() => {
        update((item) =>
          item.id === alert.id
            ? { ...item, read: false }
            : item,
        );
      });
    }
  };

  const markAll = () => {
    const ids = alerts
      .filter((alert) => !alert.read)
      .map((alert) => alert.id);

    if (ids.length === 0) return;

    update((alert) => ({
      ...alert,
      read: true,
    }));

    alertService.markAllRead(ids).catch(() => {
      data.refresh();
    });
  };

  const options: {
    value: Filter;
    label: string;
    count?: number;
  }[] = [
    { value: 'ALL', label: 'Toutes' },
    {
      value: 'UNREAD',
      label: 'Non lues',
      count: counts.UNREAD,
    },
    { value: 'ACCIDENT', label: 'Accidents', count: counts.ACCIDENT },
    { value: 'ROUTE_BLOQUEE', label: 'Routes bloquées', count: counts.ROUTE_BLOQUEE },
    { value: 'TRAVAUX', label: 'Travaux', count: counts.TRAVAUX },
    { value: 'EMBOUTEILLAGE', label: 'Embouteillages', count: counts.EMBOUTEILLAGE },
    { value: 'DANGER', label: 'Dangers', count: counts.DANGER },
    { value: 'IMPORTANTE', label: 'Importantes', count: counts.IMPORTANTE },
  ];

  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader
        title="Alertes"
        subtitle={
          data.data
            ? `${data.data.unreadCount} non lue(s)`
            : undefined
        }
        right={
          counts.UNREAD ? (
            <Pressable
              onPress={markAll}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Tout marquer comme lu"
            >
              <Ionicons
                name="checkmark-done"
                size={24}
                color={c.accent}
              />
            </Pressable>
          ) : undefined
        }
      />

      <ChipRow
        options={options}
        value={filter}
        onChange={setFilter}
      />

      {data.loading && !data.data ? (
        <LoadingView message="Chargement des alertes…" />
      ) : data.error && !data.data ? (
        <ErrorView
          error={data.error}
          onRetry={data.reload}
        />
      ) : (
        <FlatList
          data={visible}
          keyExtractor={(alert) => String(alert.id)}
          contentContainerStyle={{
            paddingTop: spacing.md,
            paddingBottom: 40,
          }}
          refreshControl={
            <RefreshControl
              refreshing={data.refreshing}
              onRefresh={() => { void data.refresh(); }}
              tintColor={c.accent}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="notifications-off-outline"
              title={
                filter === 'UNREAD'
                  ? 'Tout est lu'
                  : 'Aucune alerte'
              }
              message="Les alertes disponibles apparaîtront ici."
            />
          }
          renderItem={({ item }) => (
            <IncidentCard
              icon={alertTypeMeta[item.type].icon}
              color={severityMeta[item.severity].color}
              title={item.title}
              location={item.address}
              createdAt={item.createdAt}
              severity={item.severity}
              distanceMeters={item.distanceMeters}
              unread={!item.read}
              onPress={() => open(item)}
              footer={
                expanded === item.id ? (
                  <View
                    style={[
                      styles.details,
                      { borderTopColor: c.border },
                    ]}
                  >
                    <Text
                      style={[
                        typography.body,
                        { color: c.text },
                      ]}
                    >
                      {item.message}
                    </Text>

                    <Text
                      style={[
                        typography.caption,
                        {
                          color: c.textSecondary,
                          marginTop: 8,
                        },
                      ]}
                    >
                      {alertTypeMeta[item.type].label} • {formatDateTime(item.createdAt)}
                      {` • rayon ${Math.round(item.radiusM / 100) / 10} km`}
                    </Text>

                    {item.latitude != null &&
                    item.longitude != null ? (
                      <View style={styles.actions}>
                        <AppButton
                          title="Sur la carte"
                          icon="map"
                          size="md"
                          variant="ghost"
                          style={{ flex: 1 }}
                          onPress={() =>
                            navigation.navigate('Tabs', {
                              screen: 'Map',
                              params: {
                                focus: {
                                  latitude: item.latitude as number,
                                  longitude: item.longitude as number,
                                  reportId: item.reportId ?? undefined,
                                },
                              },
                            })
                          }
                        />
                        {item.reportId ? (
                          <AppButton
                            title="Détails"
                            icon="information-circle"
                            size="md"
                            variant="secondary"
                            style={{ flex: 1 }}
                            onPress={() => navigation.navigate('IncidentDetail', { reportId: item.reportId as number })}
                          />
                        ) : null}
                      </View>
                    ) : null}
                  </View>
                ) : null
              }
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  details: {
    borderTopWidth: 1,
    marginTop: spacing.md,
    paddingTop: spacing.md,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
});

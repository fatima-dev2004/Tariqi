import React from 'react';
import { ActivityIndicator, FlatList, RefreshControl, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { IncidentCard } from '../components/IncidentCard';
import { Pill } from '../components/SeverityBadge';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { spacing, typography, useTheme } from '../theme';
import { usePagedList } from '../hooks/usePagedList';
import { reportService } from '../services/reportService';
import { categoryMeta, statusMeta } from '../utils/labels';
import type { MainStackParamList } from '../navigation/types';
import type { Report } from '../types';

/** Historique paginé des signalements de l'utilisateur, avec statut de traitement. */
export function MyReportsScreen({ navigation }: NativeStackScreenProps<MainStackParamList, 'MyReports'>) {
  const c = useTheme();
  const list = usePagedList<Report>((page) => reportService.mine(page));
  return (
    <ScreenContainer edges={['top']}>
      <ScreenHeader title="Mes signalements" />
      {list.loading ? (
        <LoadingView />
      ) : list.error && list.items.length === 0 ? (
        <ErrorView error={list.error} onRetry={list.reload} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={(r) => String(r.id)}
          onEndReached={list.loadMore}
          onEndReachedThreshold={0.4}
          refreshControl={<RefreshControl refreshing={list.refreshing} onRefresh={list.refresh} tintColor={c.accent} />}
          contentContainerStyle={{ paddingBottom: 40 }}
          ListEmptyComponent={<EmptyState icon="megaphone-outline" title="Aucun signalement" message="Signalez un incident pour aider la communauté."
            actionLabel="Signaler un problème" onAction={() => navigation.navigate('Tabs', { screen: 'Report' })} />}
          ListFooterComponent={list.loadingMore ? <ActivityIndicator color={c.accent} style={{ margin: spacing.lg }} /> : undefined}
          renderItem={({ item }) => (
            <IncidentCard
              icon={categoryMeta[item.category].icon}
              color={categoryMeta[item.category].color}
              title={item.categoryLabel}
              location={item.address}
              createdAt={item.createdAt}
              severity={item.severity}
              onPress={() => navigation.navigate('IncidentDetail', { reportId: item.id })}
              footer={
                <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: spacing.sm, gap: spacing.sm }}>
                  <Pill label={statusMeta[item.status].label} color={statusMeta[item.status].color} />
                  <Text style={[typography.caption, { color: c.textSecondary }]}>
                    👍 {item.confirmations} • 👎 {item.rejections}
                  </Text>
                </View>
              }
            />
          )}
        />
      )}
    </ScreenContainer>
  );
}

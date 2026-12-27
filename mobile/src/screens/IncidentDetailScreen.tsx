import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import MapView, { Marker } from '../components/PlatformMap';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Card } from '../components/Card';
import { AppButton } from '../components/AppButton';
import { SeverityBadge, Pill } from '../components/SeverityBadge';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { StatusBanner } from '../components/StatusBanner';
import { ChipRow } from '../components/Chip';
import { darkMapStyle } from '../components/mapStyle';
import { radius, spacing, typography, useTheme } from '../theme';
import { useAsync } from '../hooks/useAsync';
import { reportService } from '../services/reportService';
import { useAuthStore } from '../store/authStore';
import { useTripStore } from '../store/tripStore';
import { categoryMeta, statusMeta } from '../utils/labels';
import { formatDateTime, formatRelative } from '../utils/format';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { ReportStatus } from '../types';

/** Détail d'un incident : photo, informations, validation communautaire et statut de traitement. */
export function IncidentDetailScreen({ navigation, route }: NativeStackScreenProps<MainStackParamList, 'IncidentDetail'>) {
  const c = useTheme();
  const user = useAuthStore((s) => s.user);
  const setDestination = useTripStore((s) => s.setDestination);
  const report = useAsync(() => reportService.get(route.params.reportId), [route.params.reportId]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const isModerator = !!user?.roles.some((r) => r === 'ROLE_ADMIN' || r === 'ROLE_MODERATOR');

  const act = async (fn: () => Promise<unknown>, success: string) => {
    setBusy(true);
    setMessage(null);
    try {
      await fn();
      await report.refresh();
      setMessage({ tone: 'success', text: success });
    } catch (e) {
      setMessage({ tone: 'danger', text: toAppError(e).message });
    } finally {
      setBusy(false);
    }
  };

  if (report.loading && !report.data) return <ScreenContainer><ScreenHeader title="Incident" /><LoadingView /></ScreenContainer>;
  if (report.error && !report.data) return <ScreenContainer><ScreenHeader title="Incident" /><ErrorView error={report.error} onRetry={report.reload} /></ScreenContainer>;
  const r = report.data;
  if (!r) return null;
  const meta = categoryMeta[r.category];
  const st = statusMeta[r.status];
  const active = ['EN_ATTENTE', 'VALIDE', 'EN_COURS'].includes(r.status);

  return (
    <ScreenContainer scroll edges={['top', 'bottom']}>
      <ScreenHeader title={r.categoryLabel} subtitle={`Signalé ${formatRelative(r.createdAt)} par ${r.mine ? 'vous' : r.authorName}`} />
      {r.photoUrl ? <Image source={{ uri: r.photoUrl }} style={styles.photo} accessibilityLabel="Photo du signalement" /> : null}

      <Card>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: `${meta.color}22` }]}>
            <Ionicons name={meta.icon} size={24} color={meta.color} />
          </View>
          <View style={{ flex: 1, marginLeft: spacing.md }}>
            <Text style={[typography.h3, { color: c.text }]}>{r.address ?? 'Position GPS'}</Text>
            <Text style={[typography.small, { color: c.textSecondary }]}>{formatDateTime(r.createdAt)}</Text>
          </View>
          <SeverityBadge severity={r.severity} />
        </View>
        {r.description ? <Text style={[typography.body, { color: c.text, marginTop: spacing.md }]}>{r.description}</Text> : null}
        <View style={[styles.statusRow, { borderTopColor: c.border }]}>
          <Ionicons name={st.icon} size={18} color={st.color} />
          <Text style={[typography.smallBold, { color: st.color, marginLeft: 6, flex: 1 }]}>{st.label}</Text>
          <Text style={[typography.small, { color: c.textSecondary }]}>👍 {r.confirmations}  👎 {r.rejections}</Text>
        </View>
      </Card>

      <View style={[styles.map, { borderColor: c.border }]}>
        <MapView style={StyleSheet.absoluteFill} initialRegion={{ latitude: r.latitude, longitude: r.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}
          customMapStyle={c.mode === 'dark' ? darkMapStyle : []} userInterfaceStyle={c.mode} scrollEnabled={false} liteMode>
          <Marker coordinate={r} pinColor={meta.color} />
        </MapView>
      </View>

      {message ? <StatusBanner tone={message.tone} message={message.text} /> : null}

      {active && !r.mine ? (
        <>
          <Text style={[typography.h3, { color: c.text, marginTop: spacing.lg }]}>Cet incident est-il toujours présent ?</Text>
          <Text style={[typography.small, { color: c.textSecondary, marginBottom: spacing.md }]}>Votre vote aide à valider ou rejeter le signalement.</Text>
          <View style={styles.votes}>
            <AppButton title={r.myVote === 'CONFIRM' ? 'Confirmé' : 'Confirmer'} icon="thumbs-up" size="md"
              variant={r.myVote === 'CONFIRM' ? 'primary' : 'secondary'} style={{ flex: 1 }} loading={busy}
              onPress={() => act(() => reportService.vote(r.id, 'CONFIRM'), 'Merci, votre confirmation est enregistrée.')} />
            <AppButton title={r.myVote === 'REJECT' ? 'Infirmé' : 'Plus présent'} icon="thumbs-down" size="md"
              variant={r.myVote === 'REJECT' ? 'danger' : 'ghost'} style={{ flex: 1 }} loading={busy}
              onPress={() => act(() => reportService.vote(r.id, 'REJECT'), 'Merci, votre avis est enregistré.')} />
          </View>
        </>
      ) : null}

      {active && r.mine ? (
        <AppButton title="Marquer comme résolu" icon="checkmark-done" variant="secondary" style={{ marginTop: spacing.lg }} loading={busy}
          onPress={() => act(() => reportService.updateStatus(r.id, 'RESOLU'), 'Signalement clôturé.')} />
      ) : null}

      {isModerator ? (
        <View style={{ marginTop: spacing.lg }}>
          <Text style={[typography.smallBold, { color: c.textSecondary, marginBottom: 6 }]}>Modération — statut de traitement</Text>
          <ChipRow<ReportStatus>
            options={(['EN_ATTENTE', 'VALIDE', 'EN_COURS', 'RESOLU', 'REJETE'] as ReportStatus[]).map((s) => ({ value: s, label: statusMeta[s].label.split(' ')[0] }))}
            value={r.status}
            onChange={(s) => act(() => reportService.updateStatus(r.id, s), 'Statut mis à jour.')}
          />
        </View>
      ) : null}

      <View style={styles.votes}>
        <AppButton title="Voir sur la carte" icon="map" variant="ghost" size="md" style={{ flex: 1, marginTop: spacing.lg }}
          onPress={() => navigation.navigate('Tabs', { screen: 'Map', params: { focus: { latitude: r.latitude, longitude: r.longitude, reportId: r.id } } })} />
        <AppButton title="Éviter / s'y rendre" icon="navigate" variant="ghost" size="md" style={{ flex: 1, marginTop: spacing.lg }}
          onPress={() => {
            setDestination({ label: r.address ?? r.categoryLabel, latitude: r.latitude, longitude: r.longitude });
            navigation.navigate('Route', { autoPlan: true });
          }} />
      </View>
      {!active ? <View style={{ marginTop: spacing.md }}><Pill label="Ce signalement n'est plus actif" color={c.textSecondary} /></View> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  photo: { width: '100%', height: 200, borderRadius: radius.lg, marginBottom: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'center' },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  statusRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, marginTop: spacing.md, paddingTop: spacing.md },
  map: { height: 160, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, marginTop: spacing.lg },
  votes: { flexDirection: 'row', gap: spacing.sm },
});

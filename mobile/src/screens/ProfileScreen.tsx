import React, { useState } from 'react';
import { Alert as RNAlert, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { Avatar } from '../components/Avatar';
import { Card } from '../components/Card';
import { SectionHeader } from '../components/SectionHeader';
import { ChipRow } from '../components/Chip';
import { StatusBanner } from '../components/StatusBanner';
import { AppButton } from '../components/AppButton';
import { fonts, spacing, typography, useTheme } from '../theme';
import { useAuthStore } from '../store/authStore';
import { useThemeStore } from '../store/themeStore';
import { userService } from '../services/userService';
import { trafficService } from '../services/trafficService';
import { useAsync } from '../hooks/useAsync';
import { toAppError } from '../utils/errors';
import type { IconName } from '../utils/labels';
import type { MainStackParamList } from '../navigation/types';
import type { ThemePreference } from '../types';

const INTEGRATION_LABELS: Record<string, string> = {
  routing: 'Calcul d’itinéraires',
  geocoding: 'Recherche de lieux',
  parkings: 'Parkings',
  weather: 'Météo',
  liveTraffic: 'Trafic temps réel',
  ai: 'Assistant IA',
  mail: 'Emails',
  push: 'Notifications push',
};

/** Écran 12 — Profil : informations, historique, favoris, signalements, préférences, thème, déconnexion. */
export function ProfileScreen() {
  const c = useTheme();
  const navigation = useNavigation<NativeStackNavigationProp<MainStackParamList>>();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const preference = useThemeStore((s) => s.preference);
  const setPreference = useThemeStore((s) => s.setPreference);
  const [message, setMessage] = useState<{ tone: 'success' | 'danger'; text: string } | null>(null);
  const [uploading, setUploading] = useState(false);
  const stats = useAsync(() => userService.stats(), []);
  const integrations = useAsync(() => trafficService.integrations(), []);

  useFocusEffect(
    React.useCallback(() => {
      stats.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  if (!user) return null;

  const savePreferences = async (theme: ThemePreference, notifications: boolean) => {
    const previous = { theme: preference, notifications: user.notificationsEnabled };
    setPreference(theme);
    setUser({ ...user, themePreference: theme, notificationsEnabled: notifications });
    try {
      setUser(await userService.updatePreferences(theme, notifications));
    } catch (e) {
      setPreference(previous.theme);
      setUser({ ...user, notificationsEnabled: previous.notifications });
      setMessage({ tone: 'danger', text: toAppError(e).message });
    }
  };

  const changeAvatar = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      setMessage({ tone: 'danger', text: "Autorisez l'accès à vos photos pour changer d'avatar." });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.6 });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      setUser(await userService.uploadAvatar(res.assets[0].uri, res.assets[0].mimeType ?? 'image/jpeg'));
      setMessage({ tone: 'success', text: 'Photo de profil mise à jour.' });
    } catch (e) {
      setMessage({ tone: 'danger', text: toAppError(e).message });
    } finally {
      setUploading(false);
    }
  };

  const confirmLogout = () =>
    RNAlert.alert('Déconnexion', 'Voulez-vous vous déconnecter de TARIQI ?', [
      { text: 'Annuler', style: 'cancel' },
      { text: 'Se déconnecter', style: 'destructive', onPress: () => logout() },
    ]);

  const menu: { icon: IconName; label: string; onPress: () => void; count?: number }[] = [
    { icon: 'create-outline', label: 'Modifier le profil', onPress: () => navigation.navigate('EditProfile') },
    { icon: 'time-outline', label: 'Historique des trajets', onPress: () => navigation.navigate('TripHistory'), count: stats.data?.trips },
    { icon: 'star-outline', label: 'Lieux favoris', onPress: () => navigation.navigate('Favorites'), count: stats.data?.favorites },
    { icon: 'megaphone-outline', label: 'Mes signalements', onPress: () => navigation.navigate('MyReports'), count: stats.data?.reports },
  ];

  return (
    <ScreenContainer scroll refreshing={stats.refreshing} onRefresh={() => { stats.refresh(); integrations.refresh(); }}>
      <View style={styles.top}>
        <Pressable onPress={changeAvatar} accessibilityRole="button" accessibilityLabel="Changer la photo de profil">
          <Avatar name={user.fullName} uri={user.avatarUrl} size={92} />
          <View style={[styles.camera, { backgroundColor: c.primary, borderColor: c.background }]}>
            <Ionicons name={uploading ? 'hourglass' : 'camera'} size={14} color="#fff" />
          </View>
        </Pressable>
        <Text style={[typography.h1, { color: c.text, marginTop: spacing.md }]}>{user.fullName}</Text>
        <Text style={[typography.body, { color: c.textSecondary }]}>{user.email}</Text>
        <Text style={[typography.body, { color: c.textSecondary }]}>{user.phone ?? 'Téléphone non renseigné'}</Text>
      </View>

      {message ? <StatusBanner tone={message.tone} message={message.text} /> : null}

      <View style={styles.stats}>
        {[
          { label: 'Trajets', value: stats.data?.trips ?? '–' },
          { label: 'km parcourus', value: stats.data?.totalDistanceKm ?? '–' },
          { label: 'Signalements validés', value: stats.data?.validatedReports ?? '–' },
        ].map((s) => (
          <Card key={s.label} style={styles.stat}>
            <Text style={[typography.h2, { color: c.text }]}>{String(s.value)}</Text>
            <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center' }]}>{s.label}</Text>
          </Card>
        ))}
      </View>

      <Card style={{ padding: 0, marginTop: spacing.lg }}>
        {menu.map((m, i) => (
          <Pressable key={m.label} onPress={m.onPress} accessibilityRole="button"
            style={({ pressed }) => [styles.menuRow, i < menu.length - 1 && { borderBottomWidth: 1, borderBottomColor: c.border }, pressed && { opacity: 0.7 }]}>
            <View style={[styles.menuIcon, { backgroundColor: `${c.primary}1F` }]}>
              <Ionicons name={m.icon} size={20} color={c.primary} />
            </View>
            <Text style={[typography.bodyMedium, { color: c.text, flex: 1 }]}>{m.label}</Text>
            {m.count ? <Text style={[styles.count, { color: c.accent }]}>{m.count}</Text> : null}
            <Ionicons name="chevron-forward" size={18} color={c.textSecondary} />
          </Pressable>
        ))}
      </Card>

      <SectionHeader title="Préférences" />
      <Card>
        <Text style={[typography.smallBold, { color: c.textSecondary, marginBottom: spacing.sm }]}>Thème de l'application</Text>
        <ChipRow<ThemePreference>
          options={[
            { value: 'DARK', label: 'Sombre', icon: 'moon' },
            { value: 'LIGHT', label: 'Clair', icon: 'sunny' },
            { value: 'SYSTEM', label: 'Système', icon: 'phone-portrait-outline' },
          ]}
          value={preference}
          onChange={(t) => savePreferences(t, user.notificationsEnabled)}
        />
        <View style={[styles.switchRow, { borderTopColor: c.border }]}>
          <Ionicons name="notifications-outline" size={20} color={c.text} />
          <Text style={[typography.bodyMedium, { color: c.text, flex: 1, marginLeft: 10 }]}>Alertes à proximité</Text>
          <Switch value={user.notificationsEnabled} onValueChange={(v) => savePreferences(preference, v)}
            trackColor={{ true: c.primary, false: c.border }} thumbColor="#fff" accessibilityLabel="Alertes à proximité" />
        </View>
      </Card>

      <SectionHeader title="État des services" />
      <Card>
        {integrations.data ? (
          Object.entries(integrations.data.integrations).map(([key, st]) => (
            <View key={key} style={styles.integration} accessibilityLabel={`${INTEGRATION_LABELS[key] ?? key} : ${st.configured ? 'actif' : 'non configuré'}`}>
              <View style={[styles.dot, { backgroundColor: st.configured ? c.success : c.warning }]} />
              <Text style={[typography.small, { color: c.text, flex: 1 }]}>{INTEGRATION_LABELS[key] ?? key}</Text>
              <Text style={[typography.caption, { color: st.configured ? c.success : c.warning }]}>
                {st.configured ? st.provider : 'Non configuré'}
              </Text>
            </View>
          ))
        ) : (
          <Text style={[typography.small, { color: c.textSecondary }]}>
            {integrations.error ? integrations.error.message : 'Vérification…'}
          </Text>
        )}
      </Card>

      <AppButton title="Déconnexion" icon="log-out-outline" variant="ghost" onPress={confirmLogout} style={{ marginTop: spacing.xl }} />
      <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center', marginTop: spacing.md }]}>
        TARIQI Smart City Mobility • v1.0.0 • Cartographie © OpenStreetMap
      </Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  top: { alignItems: 'center', marginTop: spacing.xl },
  camera: { position: 'absolute', right: 0, bottom: 0, width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 3 },
  stats: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl },
  stat: { flex: 1, alignItems: 'center', paddingVertical: spacing.md, paddingHorizontal: 6 },
  menuRow: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg },
  menuIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  count: { fontFamily: fonts.bold, marginRight: 8 },
  switchRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, marginTop: spacing.lg, paddingTop: spacing.md },
  integration: { flexDirection: 'row', alignItems: 'center', paddingVertical: 7 },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
});

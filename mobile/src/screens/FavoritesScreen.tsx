import React, { useCallback } from 'react';
import { Alert as RNAlert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { Card } from '../components/Card';
import { LoadingView } from '../components/LoadingView';
import { ErrorView } from '../components/ErrorView';
import { EmptyState } from '../components/EmptyState';
import { AppButton } from '../components/AppButton';
import { spacing, typography, useTheme } from '../theme';
import { useAsync } from '../hooks/useAsync';
import { userService } from '../services/userService';
import { useTripStore } from '../store/tripStore';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { Favorite } from '../types';

/** Lieux favoris : ajout, suppression, itinéraire en un geste. */
export function FavoritesScreen({ navigation }: NativeStackScreenProps<MainStackParamList, 'Favorites'>) {
  const c = useTheme();
  const favorites = useAsync(() => userService.favorites(), []);
  const setDestination = useTripStore((s) => s.setDestination);

  useFocusEffect(
    useCallback(() => {
      favorites.refresh();
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []),
  );

  const remove = (f: Favorite) =>
    RNAlert.alert('Supprimer ce lieu ?', f.label, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: async () => {
          try {
            await userService.deleteFavorite(f.id);
            favorites.setData((favorites.data ?? []).filter((x) => x.id !== f.id));
          } catch (e) {
            RNAlert.alert('Erreur', toAppError(e).message);
          }
        },
      },
    ]);

  return (
    <ScreenContainer edges={['top', 'bottom']}>
      <ScreenHeader title="Lieux favoris" />
      {favorites.loading && !favorites.data ? (
        <LoadingView />
      ) : favorites.error && !favorites.data ? (
        <ErrorView error={favorites.error} onRetry={favorites.reload} />
      ) : (
        <FlatList
          data={favorites.data ?? []}
          keyExtractor={(f) => String(f.id)}
          ListEmptyComponent={<EmptyState icon="star-outline" title="Aucun lieu favori" message="Enregistrez vos adresses fréquentes : maison, travail, université…" />}
          renderItem={({ item }) => (
            <Card style={{ marginBottom: spacing.md }} onPress={() => {
              setDestination({ label: item.label, latitude: item.latitude, longitude: item.longitude });
              navigation.navigate('Route', { autoPlan: true });
            }} accessibilityLabel={`Itinéraire vers ${item.label}`}>
              <View style={styles.row}>
                <Ionicons name="star" size={22} color={c.warning} />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={[typography.bodyMedium, { color: c.text }]}>{item.label}</Text>
                  {item.address ? <Text style={[typography.small, { color: c.textSecondary }]} numberOfLines={1}>{item.address}</Text> : null}
                </View>
                <Pressable onPress={() => remove(item)} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Supprimer ${item.label}`}>
                  <Ionicons name="trash-outline" size={20} color={c.danger} />
                </Pressable>
              </View>
            </Card>
          )}
        />
      )}
      <AppButton title="Ajouter un lieu" icon="add" onPress={() => navigation.navigate('Search', { target: 'favorite' })} style={{ marginBottom: spacing.lg }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({ row: { flexDirection: 'row', alignItems: 'center' } });

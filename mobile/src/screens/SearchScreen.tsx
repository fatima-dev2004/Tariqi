import React, { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { ScreenContainer } from '../components/ScreenContainer';
import { ScreenHeader } from '../components/ScreenHeader';
import { AppInput } from '../components/AppInput';
import { EmptyState } from '../components/EmptyState';
import { StatusBanner } from '../components/StatusBanner';
import { spacing, typography, useTheme } from '../theme';
import { useDebounce } from '../hooks/useDebounce';
import { useAsync } from '../hooks/useAsync';
import { trafficService } from '../services/trafficService';
import { userService } from '../services/userService';
import { useLocationStore } from '../store/locationStore';
import { useTripStore } from '../store/tripStore';
import { formatDistance } from '../utils/format';
import { toAppError } from '../utils/errors';
import type { MainStackParamList } from '../navigation/types';
import type { NamedPoint, Place } from '../types';

/** Sélection de destination / départ / lieu favori (recherche OpenStreetMap). */
export function SearchScreen({ navigation, route }: NativeStackScreenProps<MainStackParamList, 'Search'>) {
  const c = useTheme();
  const target = route.params.target;
  const position = useLocationStore((s) => s.position);
  const { setDestination, setOrigin } = useTripStore();
  const [query, setQuery] = useState('');
  const [label, setLabel] = useState('');
  const [labelError, setLabelError] = useState<string>();
  const debounced = useDebounce(query, 400);
  const [results, setResults] = useState<Place[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const favorites = useAsync(() => userService.favorites(), [], { immediate: target !== 'favorite' });

  useEffect(() => {
    if (debounced.trim().length < 2) {
      setResults([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    trafficService
      .searchPlaces(debounced, position?.latitude, position?.longitude)
      .then((r) => {
        if (!cancelled) {
          setResults(r);
          setError(null);
        }
      })
      .catch((e) => !cancelled && setError(toAppError(e).message))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [debounced, position?.latitude, position?.longitude]);

  const choose = async (point: NamedPoint) => {
    if (target === 'favorite') {
      if (!label.trim()) {
        setLabelError('Donnez un nom à ce lieu (ex. Maison, Travail).');
        return;
      }
      try {
        await userService.addFavorite({ label: label.trim(), address: point.label, icon: 'star', latitude: point.latitude, longitude: point.longitude });
        navigation.goBack();
      } catch (e) {
        setError(toAppError(e).message);
      }
      return;
    }
    if (target === 'origin') setOrigin(point);
    else setDestination(point);
    if (navigation.canGoBack() && navigation.getState().routes.some((r) => r.name === 'Route')) navigation.goBack();
    else navigation.replace('Route', { autoPlan: true });
  };

  const title = target === 'origin' ? 'Point de départ' : target === 'favorite' ? 'Ajouter un lieu favori' : 'Où souhaitez-vous aller ?';

  return (
    <ScreenContainer keyboard edges={['top', 'bottom']}>
      <ScreenHeader title={title} />
      {target === 'favorite' ? (
        <AppInput label="Nom du lieu" icon="bookmark-outline" placeholder="Maison, Travail…" value={label}
          onChangeText={(t) => { setLabel(t); setLabelError(undefined); }} error={labelError} maxLength={80} />
      ) : null}
      <AppInput icon="search" placeholder="Adresse, quartier, lieu…" value={query} onChangeText={setQuery} autoFocus={target !== 'favorite'}
        returnKeyType="search" right={loading ? <ActivityIndicator color={c.accent} /> : null} />
      {error ? <StatusBanner tone="danger" message={error} /> : null}

      <FlatList
        data={results}
        keyExtractor={(p) => p.id}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          query.trim().length < 2 ? (
            <View>
              {target === 'origin' && position ? (
                <Row icon="locate" color={c.primary} title="Ma position" subtitle="Position GPS actuelle"
                  onPress={() => choose({ label: 'Ma position', ...position })} />
              ) : null}
              {target !== 'favorite' && favorites.data && favorites.data.length > 0 ? (
                <>
                  <Text style={[typography.smallBold, { color: c.textSecondary, marginVertical: spacing.sm }]}>LIEUX FAVORIS</Text>
                  {favorites.data.map((f) => (
                    <Row key={f.id} icon="star" color={c.warning} title={f.label} subtitle={f.address ?? ''}
                      onPress={() => choose({ label: f.label, latitude: f.latitude, longitude: f.longitude })} />
                  ))}
                </>
              ) : null}
            </View>
          ) : undefined
        }
        ListEmptyComponent={
          debounced.trim().length >= 2 && !loading && !error ? (
            <EmptyState icon="map-outline" title="Aucun résultat" message="Essayez un autre nom de rue, de quartier ou de lieu." />
          ) : query.trim().length < 2 && target === 'favorite' ? (
            <EmptyState icon="search" title="Recherchez un lieu" message="Saisissez au moins 2 caractères." />
          ) : undefined
        }
        renderItem={({ item }) => (
          <Row icon="location-outline" color={c.accent} title={item.name} subtitle={item.address}
            trailing={item.distanceMeters != null ? formatDistance(item.distanceMeters) : undefined}
            onPress={() => choose({ label: item.name, latitude: item.latitude, longitude: item.longitude })} />
        )}
      />
      <Text style={[typography.caption, { color: c.textSecondary, textAlign: 'center', paddingVertical: spacing.sm }]}>
        Recherche © contributeurs OpenStreetMap
      </Text>
    </ScreenContainer>
  );
}

function Row({ icon, color, title, subtitle, trailing, onPress }: {
  icon: React.ComponentProps<typeof Ionicons>['name']; color: string; title: string; subtitle: string; trailing?: string; onPress: () => void;
}) {
  const c = useTheme();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, { borderBottomColor: c.border, opacity: pressed ? 0.7 : 1 }]}
      accessibilityRole="button" accessibilityLabel={`${title}, ${subtitle}`}>
      <View style={[styles.icon, { backgroundColor: `${color}22` }]}>
        <Ionicons name={icon} size={18} color={color} />
      </View>
      <View style={{ flex: 1, marginLeft: spacing.md }}>
        <Text style={[typography.bodyMedium, { color: c.text }]} numberOfLines={1}>{title}</Text>
        {subtitle ? <Text style={[typography.small, { color: c.textSecondary }]} numberOfLines={1}>{subtitle}</Text> : null}
      </View>
      {trailing ? <Text style={[typography.caption, { color: c.textSecondary }]}>{trailing}</Text> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  icon: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
});

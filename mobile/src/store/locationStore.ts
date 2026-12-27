import { create } from 'zustand';
import * as Location from 'expo-location';
import { userService } from '../services/userService';
import type { LatLng } from '../types';
import { haversine } from '../utils/geo';

type Permission = 'unknown' | 'granted' | 'denied';

interface LocationState {
  position: LatLng | null;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  permission: Permission;
  error: string | null;
  watching: boolean;
  start: () => Promise<void>;
  stop: () => void;
  refreshOnce: () => Promise<LatLng | null>;
}

let subscription: Location.LocationSubscription | null = null;
let lastSynced: LatLng | null = null;

/** Position GPS partagée par tous les écrans (une seule souscription active). */
export const useLocationStore = create<LocationState>((set, get) => ({
  position: null,
  heading: null,
  speed: null,
  accuracy: null,
  permission: 'unknown',
  error: null,
  watching: false,

  start: async () => {
    if (get().watching) return;
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      set({ permission: 'denied', error: 'Autorisez la localisation pour afficher le trafic autour de vous.' });
      return;
    }
    set({ permission: 'granted', error: null, watching: true });
    try {
      const last = await Location.getLastKnownPositionAsync();
      if (last) set({ position: { latitude: last.coords.latitude, longitude: last.coords.longitude } });
      subscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, distanceInterval: 5, timeInterval: 2000 },
        (loc) => {
          const position = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
          set({
            position,
            heading: loc.coords.heading ?? null,
            speed: loc.coords.speed ?? null,
            accuracy: loc.coords.accuracy ?? null,
          });
          // Synchronise la dernière position connue (ciblage des alertes) tous les 500 m
          if (!lastSynced || haversine(lastSynced, position) > 500) {
            lastSynced = position;
            userService.updateLocation(position.latitude, position.longitude).catch(() => undefined);
          }
        },
      );
    } catch {
      set({ error: 'Impossible d’obtenir votre position. Vérifiez que le GPS est activé.', watching: false });
    }
  },

  stop: () => {
    subscription?.remove();
    subscription = null;
    set({ watching: false });
  },

  refreshOnce: async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        set({ permission: 'denied' });
        return null;
      }
      const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      const position = { latitude: loc.coords.latitude, longitude: loc.coords.longitude };
      set({ position, permission: 'granted' });
      return position;
    } catch {
      return get().position;
    }
  },
}));

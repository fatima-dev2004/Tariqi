/** Configuration d'exécution : aucune valeur secrète ici (voir .env.example). */
const raw = process.env.EXPO_PUBLIC_API_URL ?? '';

export const API_URL = raw.replace(/\/+$/, '');
export const API_CONFIGURED = API_URL.length > 0;
export const WS_URL = API_URL.replace(/^http/, 'ws') + '/ws';
export const WEB_MAP_TILE_URL =
  process.env.EXPO_PUBLIC_WEB_MAP_TILE_URL ?? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

/** Ville de démonstration (utilisée tant que la position GPS n'est pas connue). */
export const DEFAULT_CITY = { name: 'Casablanca', latitude: 33.5731, longitude: -7.5898 };

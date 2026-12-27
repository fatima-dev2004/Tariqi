import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';

/**
 * Jetons stockés dans le trousseau sécurisé (Keychain iOS / Keystore Android).
 * Sur le web, expo-secure-store n'existe pas : on utilise localStorage (usage de test uniquement).
 */
const ACCESS = 'tariqi.accessToken';
const REFRESH = 'tariqi.refreshToken';

let accessCache: string | null = null;

const isWeb = Platform.OS === 'web';

const store = {
  async get(key: string): Promise<string | null> {
    try {
      if (isWeb) return typeof localStorage !== 'undefined' ? localStorage.getItem(key) : null;
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  async set(key: string, value: string): Promise<void> {
    if (isWeb) {
      if (typeof localStorage !== 'undefined') localStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  },
  async remove(key: string): Promise<void> {
    try {
      if (isWeb) {
        if (typeof localStorage !== 'undefined') localStorage.removeItem(key);
        return;
      }
      await SecureStore.deleteItemAsync(key);
    } catch {
      /* rien à supprimer */
    }
  },
};

export const tokenStorage = {
  async load(): Promise<{ accessToken: string | null; refreshToken: string | null }> {
    const [accessToken, refreshToken] = await Promise.all([store.get(ACCESS), store.get(REFRESH)]);
    accessCache = accessToken;
    return { accessToken, refreshToken };
  },
  getAccessToken: () => accessCache,
  getRefreshToken: () => store.get(REFRESH),
  async save(accessToken: string, refreshToken: string) {
    accessCache = accessToken;
    await Promise.all([store.set(ACCESS, accessToken), store.set(REFRESH, refreshToken)]);
  },
  async clear() {
    accessCache = null;
    await Promise.all([store.remove(ACCESS), store.remove(REFRESH)]);
  },
};
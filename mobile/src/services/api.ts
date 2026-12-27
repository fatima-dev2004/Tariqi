import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios';
import { API_URL } from '../utils/config';
import { tokenStorage } from './tokenStorage';
import type { AuthResponse } from '../types';

// Disable SSL verification in development (for Avast/antivirus HTTPS interception)
// IMPORTANT: Remove this in production builds
if (__DEV__) {
  // @ts-ignore - This is Node.js specific for development
  if (typeof process !== 'undefined' && process.env) {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
  }
}

/** Client HTTP unique : toutes les requêtes de l'application passent par cette instance. */
export const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 30000,
  headers: { Accept: 'application/json' },
});

let onSessionExpired: (() => void) | null = null;
let onTokensRefreshed: ((auth: AuthResponse) => void) | null = null;

export function setSessionHandlers(handlers: {
  onExpired: () => void;
  onRefreshed: (auth: AuthResponse) => void;
}) {
  onSessionExpired = handlers.onExpired;
  onTokensRefreshed = handlers.onRefreshed;
}

// Intercepteur de requête : ajoute le jeton JWT
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = tokenStorage.getAccessToken();
  if (token && !config.url?.startsWith('/auth/')) {
    config.headers.set('Authorization', `Bearer ${token}`);
  }
  return config;
});

// Rafraîchissement unique partagé entre requêtes concurrentes
let refreshing: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) return null;
  try {
    const { data } = await axios.post<AuthResponse>(`${API_URL}/api/auth/refresh`, { refreshToken }, { timeout: 15000 });
    await tokenStorage.save(data.accessToken, data.refreshToken);
    onTokensRefreshed?.(data);
    return data.accessToken;
  } catch (e) {
    const status = (e as AxiosError).response?.status;
    // Erreur réseau : on garde la session ; jeton refusé : on la ferme
    if (status === 401 || status === 400) return null;
    throw e;
  }
}

// Intercepteur de réponse : gère l'expiration du jeton d'accès
api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined;
    if (error.response?.status !== 401 || !original || original._retried || original.url?.startsWith('/auth/')) {
      throw error;
    }
    original._retried = true;
    refreshing ??= refreshAccessToken().finally(() => {
      refreshing = null;
    });
    const newToken = await refreshing;
    if (!newToken) {
      await tokenStorage.clear();
      onSessionExpired?.();
      throw error;
    }
    original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${newToken}` };
    return api.request(original);
  },
);

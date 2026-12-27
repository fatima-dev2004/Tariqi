import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authService } from '../services/authService';
import { userService } from '../services/userService';
import { tokenStorage } from '../services/tokenStorage';
import { setSessionHandlers } from '../services/api';
import { realtime } from '../services/realtime';
import { useThemeStore } from './themeStore';
import type { User } from '../types';
import { toAppError } from '../utils/errors';

const ONBOARDING_KEY = 'tariqi.onboardingDone';

type Status = 'loading' | 'unauthenticated' | 'authenticated';

interface AuthState {
  status: Status;
  user: User | null;
  onboardingDone: boolean;
  sessionMessage: string | null;
  bootstrap: () => Promise<void>;
  completeOnboarding: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  register: (input: { fullName: string; email: string; phone: string; password: string }) => Promise<void>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
  clearSessionMessage: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => {
  const applyUser = (user: User) => {
    set({ user, status: 'authenticated', sessionMessage: null });
    useThemeStore.getState().setPreference(user.themePreference);
    realtime.start();
  };

  setSessionHandlers({
    onExpired: () => {
      realtime.stop();
      set({ status: 'unauthenticated', user: null, sessionMessage: 'Votre session a expiré. Veuillez vous reconnecter.' });
    },
    onRefreshed: (auth) => set({ user: auth.user }),
  });

  return {
    status: 'loading',
    user: null,
    onboardingDone: false,
    sessionMessage: null,

    bootstrap: async () => {
      let refreshToken: string | null = null;
      try {
        const [onboarding] = await Promise.all([AsyncStorage.getItem(ONBOARDING_KEY), useThemeStore.getState().hydrate()]);
        set({ onboardingDone: onboarding === '1' });
        ({ refreshToken } = await tokenStorage.load());
      } catch {
        // Stockage local inaccessible : on ne reste jamais bloqué sur le splash
      }
      if (!refreshToken) {
        set({ status: 'unauthenticated' });
        return;
      }
      try {
        // Le jeton d'accès est renouvelé automatiquement par l'intercepteur s'il a expiré
        applyUser(await userService.me());
      } catch (e) {
        const err = toAppError(e);
        if (err.offline) {
          set({
            status: 'unauthenticated',
            sessionMessage: 'Serveur injoignable : reconnectez-vous lorsque la connexion sera rétablie.',
          });
        } else if (get().status === 'loading') {
          await tokenStorage.clear();
          set({ status: 'unauthenticated' });
        }
      }
    },

    completeOnboarding: async () => {
      await AsyncStorage.setItem(ONBOARDING_KEY, '1');
      set({ onboardingDone: true });
    },

    login: async (email, password) => {
      const auth = await authService.login(email, password);
      applyUser(auth.user);
    },

    register: async (input) => {
      const auth = await authService.register(input);
      applyUser(auth.user);
    },

    logout: async () => {
      realtime.stop();
      try {
        await authService.logout();
      } catch {
        await tokenStorage.clear();
      }
      set({ status: 'unauthenticated', user: null });
    },

    setUser: (user) => set({ user }),
    clearSessionMessage: () => set({ sessionMessage: null }),
  };
});

import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ThemePreference } from '../types';

const KEY = 'tariqi.theme';

interface ThemeState {
  preference: ThemePreference;
  hydrate: () => Promise<void>;
  setPreference: (p: ThemePreference) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  preference: 'DARK',
  hydrate: async () => {
    const saved = (await AsyncStorage.getItem(KEY)) as ThemePreference | null;
    if (saved === 'DARK' || saved === 'LIGHT' || saved === 'SYSTEM') set({ preference: saved });
  },
  setPreference: (preference) => {
    set({ preference });
    AsyncStorage.setItem(KEY, preference).catch(() => undefined);
  },
}));

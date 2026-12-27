import { create } from 'zustand';
import { alertService } from '../services/alertService';
import type { LatLng } from '../types';

interface AlertState {
  unreadCount: number;
  refreshUnread: (position: LatLng) => Promise<void>;
  setUnread: (n: number) => void;
  increment: () => void;
}

export const useAlertStore = create<AlertState>((set) => ({
  unreadCount: 0,
  refreshUnread: async (position) => {
    try {
      const res = await alertService.list(position.latitude, position.longitude);
      set({ unreadCount: res.unreadCount });
    } catch {
      // badge non critique
    }
  },
  setUnread: (unreadCount) => set({ unreadCount }),
  increment: () => set((s) => ({ unreadCount: s.unreadCount + 1 })),
}));

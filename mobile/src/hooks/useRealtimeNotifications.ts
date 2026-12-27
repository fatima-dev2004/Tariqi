import { useEffect } from 'react';
import { realtime } from '../services/realtime';
import { notifyLocal } from '../services/notifications';
import { useAlertStore } from '../store/alertStore';
import { useLocationStore } from '../store/locationStore';
import { useAuthStore } from '../store/authStore';
import type { Alert, RealtimeEvent } from '../types';
import { haversine } from '../utils/geo';

/** Transforme les alertes reçues en temps réel en notifications locales lorsqu'elles concernent l'utilisateur. */
export function useRealtimeNotifications() {
  const increment = useAlertStore((s) => s.increment);
  useEffect(() => {
    return realtime.subscribe((event: RealtimeEvent) => {
      if (event.type !== 'ALERT_CREATED') return;
      const alert = event.payload as Alert;
      const position = useLocationStore.getState().position;
      const user = useAuthStore.getState().user;
      if (!user?.notificationsEnabled) return;
      if (position && haversine(position, alert) > Math.max(alert.radiusM, 3000)) return;
      increment();
      notifyLocal(alert.title, alert.message, { type: 'ALERT', alertId: alert.id }).catch(() => undefined);
    });
  }, [increment]);
}

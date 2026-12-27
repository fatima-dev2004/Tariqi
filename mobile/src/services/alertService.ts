import { api } from './api';
import type { Alert, AlertList, AlertType } from '../types';

export const alertService = {
  list: async (lat: number, lng: number, opts: { radius?: number; type?: AlertType; unreadOnly?: boolean } = {}) =>
    (
      await api.get<AlertList>('/alerts', {
        params: { lat, lng, radius: opts.radius ?? 10000, type: opts.type, unreadOnly: opts.unreadOnly },
      })
    ).data,

  get: async (id: number) => (await api.get<Alert>(`/alerts/${id}`)).data,

  markRead: (id: number) => api.post(`/alerts/${id}/read`),

  markAllRead: (alertIds: number[]) => api.post('/alerts/read-all', { alertIds }),
};

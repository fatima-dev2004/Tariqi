import { api } from './api';
import type { Favorite, ThemePreference, User, UserStats } from '../types';
import { normalizePhone } from '../utils/validation';

export const userService = {
  me: async () => (await api.get<User>('/users/me')).data,

  updateProfile: async (fullName: string, phone: string) =>
    (await api.put<User>('/users/me', { fullName: fullName.trim(), phone: normalizePhone(phone) })).data,

  changePassword: (currentPassword: string, newPassword: string) =>
    api.put('/users/me/password', { currentPassword, newPassword }),

  updatePreferences: async (themePreference: ThemePreference, notificationsEnabled: boolean) =>
    (await api.put<User>('/users/me/preferences', { themePreference, notificationsEnabled })).data,

  uploadAvatar: async (uri: string, mimeType = 'image/jpeg') => {
    const form = new FormData();
    const ext = mimeType.split('/')[1] ?? 'jpg';
    form.append('file', { uri, name: `avatar.${ext}`, type: mimeType } as unknown as Blob);
    return (await api.post<User>('/users/me/avatar', form, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },

  registerPushToken: (token: string) => api.put('/users/me/push-token', { token }),

  updateLocation: (latitude: number, longitude: number) => api.put('/users/me/location', { latitude, longitude }),

  stats: async () => (await api.get<UserStats>('/users/me/stats')).data,

  favorites: async () => (await api.get<Favorite[]>('/users/me/favorites')).data,

  addFavorite: async (fav: Omit<Favorite, 'id'>) => (await api.post<Favorite>('/users/me/favorites', fav)).data,

  deleteFavorite: (id: number) => api.delete(`/users/me/favorites/${id}`),
};

import { api } from './api';
import { tokenStorage } from './tokenStorage';
import type { AuthResponse } from '../types';
import { normalizePhone } from '../utils/validation';

export const authService = {
  async login(email: string, password: string): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/login', { email: email.trim(), password });
    await tokenStorage.save(data.accessToken, data.refreshToken);
    return data;
  },

  async register(input: { fullName: string; email: string; phone: string; password: string }): Promise<AuthResponse> {
    const { data } = await api.post<AuthResponse>('/auth/register', {
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: normalizePhone(input.phone),
      password: input.password,
    });
    await tokenStorage.save(data.accessToken, data.refreshToken);
    return data;
  },

  async logout(): Promise<void> {
    const refreshToken = await tokenStorage.getRefreshToken();
    try {
      if (refreshToken) await api.post('/auth/logout', { refreshToken });
    } finally {
      await tokenStorage.clear();
    }
  },

  async forgotPassword(email: string): Promise<string> {
    const { data } = await api.post<{ message: string }>('/auth/forgot-password', { email: email.trim() });
    return data.message;
  },

  async resetPassword(email: string, code: string, newPassword: string): Promise<string> {
    const { data } = await api.post<{ message: string }>('/auth/reset-password', {
      email: email.trim(),
      code: code.trim(),
      newPassword,
    });
    return data.message;
  },
};

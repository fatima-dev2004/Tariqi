import { api } from './api';
import type { CreateReportInput, PageResponse, Report, ReportCategory, ReportClassificationSuggestion, ReportStatus } from '../types';

export const reportService = {
  classify: async (description: string): Promise<ReportClassificationSuggestion> =>
    (await api.post<ReportClassificationSuggestion>('/reports/classify', { description })).data,

  async create(input: CreateReportInput, photo?: { uri: string; mimeType?: string | null }): Promise<Report> {
    if (!photo) {
      return (await api.post<Report>('/reports', input)).data;
    }
    const form = new FormData();
    form.append('data', JSON.stringify(input));
    const type = photo.mimeType ?? 'image/jpeg';
    form.append('photo', { uri: photo.uri, name: `signalement.${type.split('/')[1] ?? 'jpg'}`, type } as unknown as Blob);
    return (
      await api.post<Report>('/reports', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 60000,
      })
    ).data;
  },

  nearby: async (lat: number, lng: number, radius = 5000, category?: ReportCategory) =>
    (await api.get<Report[]>('/reports/nearby', { params: { lat, lng, radius, category } })).data,

  mine: async (page = 0, size = 20) =>
    (await api.get<PageResponse<Report>>('/reports/mine', { params: { page, size } })).data,

  get: async (id: number) => (await api.get<Report>(`/reports/${id}`)).data,

  vote: async (id: number, value: 'CONFIRM' | 'REJECT') =>
    (await api.post<Report>(`/reports/${id}/votes`, { value })).data,

  updateStatus: async (id: number, status: ReportStatus) =>
    (await api.patch<Report>(`/reports/${id}/status`, { status })).data,
};

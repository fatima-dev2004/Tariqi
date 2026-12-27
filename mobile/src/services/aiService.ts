import { api } from './api';
import type { AiStatus, ChatMessage, ChatResponse, Conversation, PageResponse } from '../types';

export const aiService = {
  status: async () => (await api.get<AiStatus>('/assistant/status')).data,

  send: async (message: string, conversationId: number | null, position?: { latitude: number; longitude: number }) =>
    (
      await api.post<ChatResponse>(
        '/assistant/chat',
        { message, conversationId, latitude: position?.latitude, longitude: position?.longitude },
        { timeout: 90000 },
      )
    ).data,

  conversations: async (page = 0) =>
    (await api.get<PageResponse<Conversation>>('/assistant/conversations', { params: { page } })).data,

  history: async (conversationId: number) =>
    (await api.get<ChatMessage[]>(`/assistant/conversations/${conversationId}/messages`)).data,

  remove: (conversationId: number) => api.delete(`/assistant/conversations/${conversationId}`),
};

import apiClient from './client';
import type { Message, MessageVersion, PaginatedResponse } from '../types';

export interface MessageQuery {
  search?: string;
  type?: string;
  state?: string;
  status?: string;
  from?: string;
  to?: string;
  tags?: string;
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export const messagesApi = {
  getAll: (query: MessageQuery = {}) =>
    apiClient.get<PaginatedResponse<Message>>('/messages', { params: query }),

  getOne: (id: string) =>
    apiClient.get<Message & { versions: MessageVersion[] }>(`/messages/${id}`),

  create: (data: Partial<Message> & { changeNote?: string }) =>
    apiClient.post<Message>('/messages', data),

  update: (id: string, data: Partial<Message> & { changeNote?: string }) =>
    apiClient.put<Message>(`/messages/${id}`, data),

  promote: (id: string, targetStatus: string, changeNote?: string) =>
    apiClient.post<Message>(`/messages/${id}/promote`, { targetStatus, changeNote }),

  rollback: (id: string, targetVersion: number) =>
    apiClient.post<Message>(`/messages/${id}/rollback`, { targetVersion }),

  delete: (id: string) =>
    apiClient.delete(`/messages/${id}`),

  getVersions: (id: string) =>
    apiClient.get<MessageVersion[]>(`/messages/${id}/versions`),

  previewActive: (state: string, datetime?: string) =>
    apiClient.get<Message[]>('/messages/preview', { params: { state, datetime } }),
};

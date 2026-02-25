import apiClient from './client';
import type { HoursOfOperation, PhoneNumber, Queue, AuditLog, ApprovalRequest, PaginatedResponse, State, ActiveConfig } from '../types';

export { messagesApi } from './messages';

export const hooApi = {
  getAll: (params?: Record<string, any>) =>
    apiClient.get<PaginatedResponse<HoursOfOperation>>('/hoo', { params }),
  getOne: (id: string) => apiClient.get<HoursOfOperation>(`/hoo/${id}`),
  getByQueue: (queueId: string) => apiClient.get<HoursOfOperation[]>(`/hoo/queue/${queueId}`),
  create: (data: Partial<HoursOfOperation> & { changeNote?: string }) =>
    apiClient.post<HoursOfOperation>('/hoo', data),
  update: (id: string, data: Partial<HoursOfOperation> & { changeNote?: string }) =>
    apiClient.put<HoursOfOperation>(`/hoo/${id}`, data),
  rollback: (id: string, targetVersion: number) =>
    apiClient.post<HoursOfOperation>(`/hoo/${id}/rollback`, { targetVersion }),
  delete: (id: string) => apiClient.delete(`/hoo/${id}`),
};

export const phoneNumbersApi = {
  getAll: (params?: Record<string, any>) =>
    apiClient.get<PaginatedResponse<PhoneNumber>>('/phone-numbers', { params }),
  getOne: (id: string) => apiClient.get<PhoneNumber>(`/phone-numbers/${id}`),
  create: (data: Partial<PhoneNumber> & { changeNote?: string }) =>
    apiClient.post<PhoneNumber>('/phone-numbers', data),
  update: (id: string, data: Partial<PhoneNumber> & { changeNote?: string }) =>
    apiClient.put<PhoneNumber>(`/phone-numbers/${id}`, data),
  delete: (id: string) => apiClient.delete(`/phone-numbers/${id}`),
};

export const queuesApi = {
  getAll: (params?: Record<string, any>) => apiClient.get<Queue[]>('/queues', { params }),
  getOne: (id: string) => apiClient.get<Queue>(`/queues/${id}`),
  create: (data: Partial<Queue>) => apiClient.post<Queue>('/queues', data),
  update: (id: string, data: Partial<Queue>) => apiClient.put<Queue>(`/queues/${id}`, data),
  delete: (id: string) => apiClient.delete(`/queues/${id}`),
};

export const auditApi = {
  getAll: (params?: Record<string, any>) =>
    apiClient.get<PaginatedResponse<AuditLog>>('/audit', { params }),
  getByEntity: (entityType: string, entityId: string) =>
    apiClient.get<AuditLog[]>(`/audit/${entityType}/${entityId}`),
};

export const approvalsApi = {
  getAll: (params?: Record<string, any>) =>
    apiClient.get<PaginatedResponse<ApprovalRequest>>('/approvals', { params }),
  getOne: (id: string) => apiClient.get<ApprovalRequest>(`/approvals/${id}`),
  request: (data: { entityType: string; entityId: string; fromStatus: string; toStatus: string; notes?: string }) =>
    apiClient.post<ApprovalRequest>('/approvals', data),
  approve: (id: string, notes?: string) =>
    apiClient.post<ApprovalRequest>(`/approvals/${id}/approve`, { notes }),
  reject: (id: string, reason: string) =>
    apiClient.post<ApprovalRequest>(`/approvals/${id}/reject`, { reason }),
};

export const statesApi = {
  getAll: () => apiClient.get<State[]>('/states'),
};

export const activeConfigApi = {
  get: (state: string, queueId?: string, datetime?: string) =>
    apiClient.get<ActiveConfig>('/active-config', { params: { state, queueId, datetime } }),
  health: () => apiClient.get('/active-config/health'),
};

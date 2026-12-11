import apiClient from './client';
import { AnalyticsSummary, Collector, HeatmapPoint, WasteReport } from '../types';

export const adminApi = {
  login: async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },

  getAnalytics: async (): Promise<AnalyticsSummary> => {
    const res = await apiClient.get('/admin/analytics');
    return res.data.data;
  },

  getHeatmapData: async (days = 30, wasteType?: string): Promise<HeatmapPoint[]> => {
    const res = await apiClient.get('/admin/heatmap', {
      params: { days, wasteType },
    });
    return res.data.data;
  },

  getReports: async (params: {
    status?: string;
    wasteType?: string;
    severity?: string;
    page?: number;
    limit?: number;
  }) => {
    const res = await apiClient.get('/admin/reports', { params });
    return res.data;
  },

  assignReport: async (
    reportId: string,
    collectorId: string,
    priority = 2,
    notes?: string
  ): Promise<WasteReport> => {
    const res = await apiClient.post(`/admin/reports/${reportId}/assign`, {
      collectorId,
      priority,
      notes,
    });
    return res.data.data;
  },

  updateReportStatus: async (
    reportId: string,
    status: 'VERIFIED' | 'RESOLVED' | 'REJECTED',
    note?: string
  ): Promise<WasteReport> => {
    const res = await apiClient.patch(`/admin/reports/${reportId}/status`, {
      status,
      ...(status === 'REJECTED' ? { rejectionReason: note } : { adminNote: note }),
    });
    return res.data.data;
  },

  getCollectors: async (): Promise<Collector[]> => {
    const res = await apiClient.get('/admin/collectors');
    return res.data.data;
  },

  createCollector: async (payload: {
    firstName: string;
    lastName: string;
    email: string;
    password: string;
    phone?: string;
  }) => {
    const res = await apiClient.post('/admin/users', {
      ...payload,
      role: 'COLLECTOR',
    });
    return res.data.data;
  },

  toggleUserStatus: async (userId: string, isActive: boolean) => {
    const res = await apiClient.patch(`/admin/users/${userId}/status`, { isActive });
    return res.data.data;
  },
};

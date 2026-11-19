import apiClient from './client';
import { AnalyticsSummary, Collector, HeatmapPoint, WasteReport } from '../types';

export const adminApi = {
  // Authentication
  login: async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    return res.data;
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },

  // Overview Analytics
  getAnalytics: async (): Promise<AnalyticsSummary> => {
    const res = await apiClient.get('/admin/analytics');
    return res.data.data;
  },

  // Heatmap Points
  getHeatmapData: async (days = 30, wasteType?: string): Promise<HeatmapPoint[]> => {
    const res = await apiClient.get('/admin/heatmap', {
      params: { days, wasteType },
    });
    return res.data.data;
  },

  // All Reports with filtering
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

  // Assign Report to Collector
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

  // Active Collectors list
  getCollectors: async (): Promise<Collector[]> => {
    const res = await apiClient.get('/admin/collectors');
    return res.data.data;
  },
};

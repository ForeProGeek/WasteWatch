import apiClient from './client';
import { WasteReport } from '../types';

export const reportsApi = {
  submitReport: async (formData: FormData): Promise<WasteReport> => {
    const res = await apiClient.post('/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },

  getMyReports: async (): Promise<WasteReport[]> => {
    const res = await apiClient.get('/reports/mine');
    return res.data.data;
  },

  getNearbyReports: async (
    latitude: number,
    longitude: number,
    radiusKm = 5
  ): Promise<WasteReport[]> => {
    const res = await apiClient.get('/reports/nearby', {
      params: { latitude, longitude, radiusKm },
    });
    return res.data.data;
  },

  getReportById: async (id: string): Promise<WasteReport> => {
    const res = await apiClient.get(`/reports/${id}`);
    return res.data.data;
  },
};

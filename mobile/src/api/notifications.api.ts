import apiClient from './client';
import { AppNotification } from '../types';

export const notificationsApi = {
  getNotifications: async (): Promise<{
    notifications: AppNotification[];
    unreadCount: number;
  }> => {
    const res = await apiClient.get('/notifications');
    return res.data.data;
  },

  markAsRead: async (id: string): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  markAllAsRead: async (): Promise<void> => {
    await apiClient.patch('/notifications/read-all');
  },
};

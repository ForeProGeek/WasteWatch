import AsyncStorage from '@react-native-async-storage/async-storage';
import { reportsApi } from '../api/reports.api';
import { buildImageFilePart } from '../utils/mediaUpload';

const OFFLINE_QUEUE_KEY = 'wastewatch_offline_reports';

export interface OfflineReportItem {
  id: string;
  title: string;
  description: string;
  wasteType: string;
  severity: string;
  latitude: number;
  longitude: number;
  address?: string;
  imageUri?: string | null;
  queuedAt: string;
}

function buildReportFormData(item: OfflineReportItem, includeImage: boolean): FormData {
  const formData = new FormData();
  formData.append('title', item.title);
  formData.append('description', item.description);
  formData.append('wasteType', item.wasteType);
  formData.append('severity', item.severity);
  formData.append('latitude', item.latitude.toString());
  formData.append('longitude', item.longitude.toString());
  if (item.address) formData.append('address', item.address);

  if (includeImage && item.imageUri) {
    formData.append('images', buildImageFilePart(item.imageUri, 'waste_photo') as any);
  }

  return formData;
}

export const offlineQueueService = {
  getQueuedReports: async (): Promise<OfflineReportItem[]> => {
    try {
      const raw = await AsyncStorage.getItem(OFFLINE_QUEUE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  },

  enqueueReport: async (item: Omit<OfflineReportItem, 'id' | 'queuedAt'>): Promise<void> => {
    const current = await offlineQueueService.getQueuedReports();
    const next: OfflineReportItem[] = [
      ...current,
      {
        ...item,
        id: `offline_${Date.now()}`,
        queuedAt: new Date().toISOString(),
      },
    ];
    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(next));
  },

  clearQueue: async (): Promise<void> => {
    await AsyncStorage.removeItem(OFFLINE_QUEUE_KEY);
  },

  syncQueuedReports: async (): Promise<{
    synced: number;
    failed: number;
    dropped: number;
  }> => {
    const queue = await offlineQueueService.getQueuedReports();
    if (queue.length === 0) return { synced: 0, failed: 0, dropped: 0 };

    const remaining: OfflineReportItem[] = [];
    let synced = 0;
    let dropped = 0;

    for (const item of queue) {
      try {
        await reportsApi.submitReport(buildReportFormData(item, true));
        synced++;
      } catch (err: any) {
        const status = err?.response?.status;
        if (!err?.response && item.imageUri) {
          // Local cached photo file may have been purged by the OS; retry once without image
          try {
            await reportsApi.submitReport(buildReportFormData(item, false));
            synced++;
            continue;
          } catch {
            remaining.push(item);
          }
        } else if (status && status >= 400 && status < 500 && status !== 401 && status !== 403 && status !== 429) {
          // Non-retryable validation failure — drop instead of blocking queue forever
          dropped++;
        } else {
          remaining.push(item);
        }
      }
    }

    await AsyncStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(remaining));
    return { synced, failed: remaining.length, dropped };
  },
};

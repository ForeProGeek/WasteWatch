import apiClient from './client';
import { CollectionTask } from '../types';

export const tasksApi = {
  getAssignedTasks: async (): Promise<CollectionTask[]> => {
    const res = await apiClient.get('/tasks/assigned');
    return res.data.data;
  },

  updateTaskStatus: async (
    taskId: string,
    status: string,
    notes?: string
  ): Promise<CollectionTask> => {
    const res = await apiClient.patch(`/tasks/${taskId}/status`, { status, notes });
    return res.data.data;
  },

  uploadProof: async (
    taskId: string,
    formData: FormData
  ): Promise<{ taskId: string; proofImageUrls: string[]; newUploads: string[] }> => {
    const res = await apiClient.post(`/tasks/${taskId}/proof`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data.data;
  },
};

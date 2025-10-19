// lib/services/activities.service.ts
import apiClient from '@/lib/api/client';
import { Activity } from '@/types/activity';

export const activitiesService = {
  async getSectorActivities(sectorId: string): Promise<Activity[]> {
    const response = await apiClient.get(`/activities/sector/${sectorId}`);
    return response.data;
  },

  async logActivity(activity: Omit<Activity, 'id' | 'createdAt'>): Promise<Activity> {
    const response = await apiClient.post('/activities', activity);
    return response.data;
  }
};
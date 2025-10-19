// lib/services/analytics.service.ts
import apiClient from '@/lib/api/client';
import { AnalyticsData } from '@/types/analytics';

export const analyticsService = {
  async getSectorAnalytics(sectorId: string): Promise<AnalyticsData> {
    const response = await apiClient.get(`/analytics/sector/${sectorId}`);
    return response.data;
  }
};
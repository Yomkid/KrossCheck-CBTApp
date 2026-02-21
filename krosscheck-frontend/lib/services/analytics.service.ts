// lib/services/analytics.service.ts

import apiClient from '@/lib/api/client';
import { 
  SectorAnalytics, 
  ExamAnalytics, 
  UserAnalytics,
  DashboardAnalytics,
  ExamStat,
  ApiResponse 
} from '@/types/analytics';

export const analyticsService = {
  /**
   * Get analytics for a specific sector
   * @param sectorId - The ID of the sector
   * @returns Promise with sector analytics data
   */
  async getSectorAnalytics(sectorId: string): Promise<SectorAnalytics> {
    try {
      console.log('🔗 [ANALYTICS] Fetching for sector:', sectorId);
      
      // Your backend returns the data directly, not wrapped in a data property
      const response = await apiClient.get<any>(`/analytics/sector/${sectorId}`);
      
      console.log('📥 [ANALYTICS] Raw response:', response.data);
      
      // The response.data is already the analytics object
      let analyticsData = response.data;
      
      // If the response is wrapped in a data property (some APIs do this)
      if (response.data && response.data.data) {
        analyticsData = response.data.data;
      }
      
      // Transform date string to Date object
      if (analyticsData.lastUpdated) {
        analyticsData.lastUpdated = new Date(analyticsData.lastUpdated);
      } else {
        analyticsData.lastUpdated = new Date();
      }
      
      console.log('✅ [ANALYTICS] Transformed data:', analyticsData);
      
      return analyticsData as SectorAnalytics;
    } catch (error) {
      console.error('❌ [ANALYTICS] Failed to fetch sector analytics:', error);
      throw error;
    }
  },

  /**
   * Get analytics for a specific exam
   * @param examId - The ID of the exam
   * @returns Promise with exam analytics data
   */
  async getExamAnalytics(examId: string): Promise<ExamAnalytics> {
    try {
      const response = await apiClient.get<any>(`/analytics/exam/${examId}`);
      
      let analyticsData = response.data;
      if (response.data && response.data.data) {
        analyticsData = response.data.data;
      }
      
      return analyticsData as ExamAnalytics;
    } catch (error) {
      console.error('❌ [ANALYTICS] Failed to fetch exam analytics:', error);
      throw error;
    }
  },

  /**
   * Get analytics for a specific user
   * @param userId - The ID of the user
   * @returns Promise with user analytics data
   */
  async getUserAnalytics(userId: string): Promise<UserAnalytics> {
    try {
      const response = await apiClient.get<any>(`/analytics/user/${userId}`);
      
      let analyticsData = response.data;
      if (response.data && response.data.data) {
        analyticsData = response.data.data;
      }
      
      // Transform date strings to Date objects
      if (analyticsData.recentAttempts) {
        analyticsData.recentAttempts = analyticsData.recentAttempts.map((attempt: any) => ({
          ...attempt,
          completedAt: new Date(attempt.completedAt)
        }));
      }
      
      return analyticsData as UserAnalytics;
    } catch (error) {
      console.error('❌ [ANALYTICS] Failed to fetch user analytics:', error);
      throw error;
    }
  },

  /**
   * Get analytics summary for dashboard
   * @param sectorId - Optional sector ID for filtering
   * @returns Promise with summary analytics
   */
  async getDashboardAnalytics(sectorId?: string): Promise<DashboardAnalytics> {
    try {
      const [sectorStats, recentActivity] = await Promise.all([
        sectorId ? this.getSectorAnalytics(sectorId) : Promise.resolve(undefined),
        apiClient.get('/analytics/recent-activity').then(res => {
          let data = res.data;
          if (res.data && res.data.data) {
            data = res.data.data;
          }
          return data;
        }).catch(() => [])
      ]);

      return {
        sectorStats,
        recentActivity: recentActivity || [],
        topPerformingExams: sectorStats?.examStats 
          ? [...sectorStats.examStats]
              .sort((a: ExamStat, b: ExamStat) => b.passRate - a.passRate)
              .slice(0, 5)
          : []
      };
    } catch (error) {
      console.error('❌ [ANALYTICS] Failed to fetch dashboard analytics:', error);
      throw error;
    }
  },

  /**
   * Get exam statistics for a sector
   * @param sectorId - The ID of the sector
   * @returns Promise with exam stats
   */
  async getExamStats(sectorId: string): Promise<ExamStat[]> {
    try {
      const analytics = await this.getSectorAnalytics(sectorId);
      return analytics.examStats || [];
    } catch (error) {
      console.error('❌ [ANALYTICS] Failed to fetch exam stats:', error);
      throw error;
    }
  }
};
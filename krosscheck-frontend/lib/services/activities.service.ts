// lib/services/activities.service.ts

import apiClient from '@/lib/api/client';
import { 
  Activity, 
  ActivitiesResponse, 
  ActivityFilters,
  CreateActivityRequest,
  RecentActivity
} from '@/types/activity';

export const activitiesService = {
  /**
   * Get activities for a specific sector with pagination
   * @param sectorId - The ID of the sector
   * @param filters - Optional filters (page, limit, type)
   * @returns Promise with paginated activities
   */
  async getSectorActivities(
    sectorId: string, 
    filters?: Omit<ActivityFilters, 'sectorId'>
  ): Promise<ActivitiesResponse> {
    try {
      const params = new URLSearchParams();
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());
      if (filters?.type) params.append('type', filters.type);
      
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const url = `/activities/sector/${sectorId}${queryString}`;
      
      console.log('🔗 [ACTIVITIES] Making request to:', url);
      
      // The backend returns { data: [...], meta: {...} } directly
      const response = await apiClient.get<any>(url);
      
      console.log('📥 [ACTIVITIES] Raw API Response:', response.data);
      
      // The response.data is already the ActivitiesResponseDto from backend
      const responseData = response.data;
      
      // Check if the response has the expected structure
      if (!responseData || !Array.isArray(responseData.data)) {
        console.error('❌ [ACTIVITIES] Unexpected response structure:', responseData);
        
        // If response is directly an array, wrap it
        if (Array.isArray(responseData)) {
          console.log('📦 [ACTIVITIES] Response is array, wrapping');
          return {
            data: this.transformActivities(responseData),
            meta: {
              total: responseData.length,
              page: filters?.page || 1,
              limit: filters?.limit || 10,
              totalPages: Math.ceil(responseData.length / (filters?.limit || 10))
            }
          };
        }
        
        throw new Error('Invalid API response structure');
      }
      
      console.log('✅ [ACTIVITIES] Success, items count:', responseData.data?.length || 0);
      
      // Transform the activities to match your frontend Activity type
      const transformedData = {
        data: this.transformActivities(responseData.data),
        meta: responseData.meta || {
          total: responseData.data.length,
          page: filters?.page || 1,
          limit: filters?.limit || 10,
          totalPages: Math.ceil(responseData.data.length / (filters?.limit || 10))
        }
      };
      
      return transformedData;
      
    } catch (error: any) {
      console.error('❌ [ACTIVITIES] Service error:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      throw error;
    }
  },

  /**
   * Transform backend activity to frontend Activity type
   */
  transformActivities(activities: any[]): Activity[] {
    return activities.map((item: any) => {
      // Create base activity
      const baseActivity = {
        id: item.id,
        user: {
          id: item.user?.id || 'unknown',
          firstName: item.user?.firstName || null,
          lastName: item.user?.lastName || null,
          email: item.user?.email || 'unknown@example.com',
          avatar: item.user?.avatar || null
        },
        metadata: {
          startedAt: item.metadata?.startedAt ? new Date(item.metadata.startedAt) : new Date(),
          completedAt: item.metadata?.completedAt ? new Date(item.metadata.completedAt) : null,
          score: item.metadata?.score || null,
          percentage: item.metadata?.percentage || null,
          passed: item.metadata?.passed || null,
          duration: item.metadata?.duration || null,
          progress: item.metadata?.progress,
          status: item.metadata?.status
        },
        timestamp: item.timestamp ? new Date(item.timestamp) : new Date()
      };
      
      if (item.type === 'COURSE_ENROLLMENT') {
        return {
          ...baseActivity,
          type: 'COURSE_ENROLLMENT'
        } as any;
      } else {
        return {
          ...baseActivity,
          type: item.type as 'EXAM_STARTED' | 'EXAM_COMPLETED',
          exam: {
            id: item.exam?.id || 'unknown',
            title: item.exam?.title || 'Unknown Exam',
            duration: item.exam?.duration || null,
            passingScore: item.exam?.passingScore || null
          }
        } as any;
      }
    });
  },

  /**
   * Get activities for a specific exam
   */
  async getExamActivities(
    examId: string,
    filters?: Pick<ActivityFilters, 'page' | 'limit'>
  ): Promise<ActivitiesResponse> {
    try {
      const params = new URLSearchParams();
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());
      
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const url = `/activities/exam/${examId}${queryString}`;
      
      const response = await apiClient.get<any>(url);
      
      const responseData = response.data;
      
      if (!responseData || !Array.isArray(responseData.data)) {
        if (Array.isArray(responseData)) {
          return {
            data: this.transformActivities(responseData),
            meta: {
              total: responseData.length,
              page: filters?.page || 1,
              limit: filters?.limit || 10,
              totalPages: Math.ceil(responseData.length / (filters?.limit || 10))
            }
          };
        }
        throw new Error('Invalid API response structure');
      }
      
      return {
        data: this.transformActivities(responseData.data),
        meta: responseData.meta
      };
    } catch (error) {
      console.error('Failed to fetch exam activities:', error);
      throw error;
    }
  },

  /**
   * Get activities for a specific user
   */
  async getUserActivities(
    userId: string,
    filters?: Pick<ActivityFilters, 'page' | 'limit'>
  ): Promise<ActivitiesResponse> {
    try {
      const params = new URLSearchParams();
      if (filters?.page) params.append('page', filters.page.toString());
      if (filters?.limit) params.append('limit', filters.limit.toString());
      
      const queryString = params.toString() ? `?${params.toString()}` : '';
      const url = `/activities/user/${userId}${queryString}`;
      
      const response = await apiClient.get<any>(url);
      
      const responseData = response.data;
      
      if (!responseData || !Array.isArray(responseData.data)) {
        if (Array.isArray(responseData)) {
          return {
            data: this.transformActivities(responseData),
            meta: {
              total: responseData.length,
              page: filters?.page || 1,
              limit: filters?.limit || 10,
              totalPages: Math.ceil(responseData.length / (filters?.limit || 10))
            }
          };
        }
        throw new Error('Invalid API response structure');
      }
      
      return {
        data: this.transformActivities(responseData.data),
        meta: responseData.meta
      };
    } catch (error) {
      console.error('Failed to fetch user activities:', error);
      throw error;
    }
  },

  /**
   * Get recent activities across the platform
   */
  async getRecentActivities(limit: number = 50): Promise<RecentActivity[]> {
    try {
      const response = await apiClient.get<any>(`/activities/recent?limit=${limit}`);
      
      const responseData = response.data;
      
      // If response is already an array
      if (Array.isArray(responseData)) {
        return responseData.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        }));
      }
      
      // If response has data property
      if (responseData && Array.isArray(responseData.data)) {
        return responseData.data.map((item: any) => ({
          ...item,
          timestamp: new Date(item.timestamp)
        }));
      }
      
      return [];
    } catch (error) {
      console.error('Failed to fetch recent activities:', error);
      throw error;
    }
  },

  /**
   * Log a new activity
   */
  async logActivity(activityData: CreateActivityRequest): Promise<Activity> {
    try {
      const response = await apiClient.post<any>('/activities', activityData);
      
      const responseData = response.data;
      const activity = responseData.data || responseData;
      
      // Transform the created activity
      const transformed = this.transformActivities([activity])[0];
      
      return transformed;
    } catch (error) {
      console.error('Failed to log activity:', error);
      throw error;
    }
  },

  /**
   * Get activities with filters
   */
  async getActivities(filters: ActivityFilters): Promise<ActivitiesResponse> {
    try {
      const params = new URLSearchParams();
      
      if (filters.type) params.append('type', filters.type);
      if (filters.userId) params.append('userId', filters.userId);
      if (filters.sectorId) params.append('sectorId', filters.sectorId);
      if (filters.examId) params.append('examId', filters.examId);
      if (filters.fromDate) params.append('fromDate', filters.fromDate.toISOString());
      if (filters.toDate) params.append('toDate', filters.toDate.toISOString());
      if (filters.page) params.append('page', filters.page.toString());
      if (filters.limit) params.append('limit', filters.limit.toString());
      
      const response = await apiClient.get<any>(`/activities?${params.toString()}`);
      
      const responseData = response.data;
      
      if (!responseData || !Array.isArray(responseData.data)) {
        if (Array.isArray(responseData)) {
          return {
            data: this.transformActivities(responseData),
            meta: {
              total: responseData.length,
              page: filters.page || 1,
              limit: filters.limit || 10,
              totalPages: Math.ceil(responseData.length / (filters.limit || 10))
            }
          };
        }
        throw new Error('Invalid API response structure');
      }
      
      return {
        data: this.transformActivities(responseData.data),
        meta: responseData.meta
      };
    } catch (error) {
      console.error('Failed to fetch activities:', error);
      throw error;
    }
  }
};
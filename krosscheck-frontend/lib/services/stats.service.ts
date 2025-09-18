// lib/services/stats.service.ts
import apiClient from '@/lib/api/client'

export const statsService = {
  getDashboardStats: async (orgId: string) => {
    try {
      console.log(`📊 Fetching stats for org: ${orgId}`)
      const response = await apiClient.get(`/orgs/${orgId}/stats`, { 
        withCredentials: true,
        timeout: 10000, // 10 second timeout
      })
      return response
    } catch (error: any) {
      console.error('❌ Stats service error:', error)
      // Return a mock response for debugging if API fails
      if (error.code === 'ECONNABORTED') {
        console.warn('⏰ Request timeout, using fallback data')
        return {
          data: {
            totalExams: 0,
            activeStudents: 0,
            totalQuestions: 0,
            averageScore: 0
          }
        }
      }
      throw error
    }
  },
}
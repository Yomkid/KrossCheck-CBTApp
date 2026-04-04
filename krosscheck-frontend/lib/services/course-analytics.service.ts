import apiClient from '@/lib/api/client'

export enum DateRange {
  TODAY       = 'today',
  YESTERDAY   = 'yesterday',
  LAST_7_DAYS = 'last7days',
  LAST_30_DAYS = 'last30days',
  THIS_MONTH  = 'thismonth',
  LAST_MONTH  = 'lastmonth',
  THIS_YEAR   = 'thisyear',
  CUSTOM      = 'custom',
}

export interface AnalyticsFilter {
  dateRange?: DateRange
  startDate?: string
  endDate?: string
  courseId?: string
  userId?: string
}

export interface CourseAnalytics {
  courseId: string
  courseTitle: string
  totalEnrollments: number
  activeEnrollments: number
  completedEnrollments: number
  completionRate: number
  averageProgress: number
  averageRating: number
  totalRevenue: number
  refundAmount: number
  netRevenue: number
}

export interface StudentAnalytics {
  userId: string
  userEmail: string
  totalCourses: number
  completedCourses: number
  averageProgress: number
  totalTimeSpent: number
  quizScores: number
  lastActive: string
}

export interface PlatformAnalytics {
  totalCourses: number
  totalStudents: number
  totalInstructors: number
  totalRevenue: number
  monthlyRevenue: number[]
  enrollmentGrowth: number
  topCourses: CourseAnalytics[]
  activeStudents: number
}

export interface RevenueAnalytics {
  totalRevenue: number
  netRevenue: number
  refundAmount: number
  monthlyRevenue: number[]
  revenueBycourse: { courseId: string; title: string; revenue: number }[]
}

export interface EngagementAnalytics {
  totalViews: number
  averageTimeSpent: number
  completionRate: number
  topLessons: { lessonId: string; title: string; views: number }[]
  dropOffPoints: { lessonId: string; title: string; dropOffRate: number }[]
}

export const analyticsService = {
  async getCourseAnalytics(
    courseId: string,
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<CourseAnalytics> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/courses/${courseId}`, { params: filter })
    return res.data
  },

  async getAllCoursesAnalytics(
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<CourseAnalytics[]> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/courses`, { params: filter })
    return res.data
  },

  async getStudentAnalytics(
    userId: string,
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<StudentAnalytics> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/student/${userId}`, { params: filter })
    return res.data
  },

  async getPlatformAnalytics(
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<PlatformAnalytics> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/platform`, { params: filter })
    return res.data
  },

  async getRevenueAnalytics(
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<RevenueAnalytics> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/revenue`, { params: filter })
    return res.data
  },

  async getEngagementAnalytics(
    orgId: string,
    filter: AnalyticsFilter = {},
  ): Promise<EngagementAnalytics> {
    const res = await apiClient.get(`/orgs/${orgId}/analytics/engagement`, { params: filter })
    return res.data
  },

  async exportCourseAnalytics(
    courseId: string,
    orgId: string,
    filter: AnalyticsFilter = {},
    format: 'csv' | 'excel' | 'pdf' = 'csv',
  ): Promise<void> {
    const res = await apiClient.get(
      `/orgs/${orgId}/analytics/export/courses/${courseId}`,
      { params: { ...filter, format }, responseType: 'blob' },
    )
    const url  = URL.createObjectURL(res.data)
    const link = document.createElement('a')
    link.href  = url
    link.download = `course-analytics-${courseId}.${format === 'excel' ? 'xlsx' : format}`
    link.click()
    URL.revokeObjectURL(url)
  },
}
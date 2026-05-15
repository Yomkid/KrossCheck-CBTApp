import apiClient from '@/lib/api/client'

export enum EnrollmentStatus {
  ACTIVE = 'ACTIVE',
  COMPLETED = 'COMPLETED',
  EXPIRED = 'EXPIRED',
  CANCELLED = 'CANCELLED',
  PENDING = 'PENDING',
}

export enum EnrollmentSource {
  DIRECT = 'DIRECT',
  BUNDLE = 'BUNDLE',
  FREE = 'FREE',
  COUPON = 'COUPON',
  INVITE = 'INVITE',
}

export interface Enrollment {
  id: string
  courseId: string
  userId: string
  progress: number
  status: EnrollmentStatus
  source?: EnrollmentSource
  startedAt: string
  completedAt?: string
  expiresAt?: string
  lastAccessedAt?: string
  certificateEligible: boolean
  certificateIssued: boolean
  pricePaid?: number
  paymentId?: string
  couponId?: string
  createdAt: string
  updatedAt: string
  completedLessons: number
  totalLessons: number
  timeSpent: number
  course: {
    id: string
    title: string
    thumbnail?: string
    duration?: number
    totalLessons?: number
    totalStudents?: number
  }
  user: {
    id: string
    email: string
    firstName?: string
    lastName?: string
    avatar?: string
  }
}

export interface EnrollmentStatistics {
  totalEnrollments: number
  activeEnrollments: number
  completedEnrollments: number
  completionRate: number
  averageProgress: number
  averageTimeToComplete: number
  revenue: number
  refunds: number
  netRevenue: number
}

export interface CreateEnrollmentDto {
  courseId: string
  couponId?: string
  source?: EnrollmentSource
  pricePaid?: number
  paymentId?: string
  expiresAt?: string
}

export interface UpdateEnrollmentDto {
  status?: EnrollmentStatus
  progress?: number
  certificateEligible?: boolean
  certificateIssued?: boolean
  completedAt?: string
  expiresAt?: string
}

export interface EnrollmentFilterDto {
  courseId?: string
  userId?: string
  status?: EnrollmentStatus
  hasCertificate?: boolean
  enrolledAfter?: string
  enrolledBefore?: string
  completedAfter?: string
  completedBefore?: string
  search?: string
}

export interface BulkEnrollmentDto {
  userIds: string[]
  courseId: string
  source?: EnrollmentSource
  pricePaid?: number
}

export interface TransferEnrollmentDto {
  newUserId: string
  reason?: string
}

export const enrollmentsService = {
  // Enroll current user in a course
  async enroll(orgId: string, dto: CreateEnrollmentDto): Promise<Enrollment> {
    const res = await apiClient.post(`/orgs/${orgId}/enrollments`, dto)
    return res.data
  },

  // List all enrollments (admin)
  async list(orgId: string, filter: EnrollmentFilterDto = {}): Promise<Enrollment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments`, { params: filter })
    return res.data
  },

  // Get one enrollment
  async getOne(enrollmentId: string, orgId: string): Promise<Enrollment> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/${enrollmentId}`)
    return res.data
  },

  // Update enrollment
  async update(enrollmentId: string, orgId: string, dto: UpdateEnrollmentDto): Promise<Enrollment> {
    const res = await apiClient.put(`/orgs/${orgId}/enrollments/${enrollmentId}`, dto)
    return res.data
  },

  // Cancel enrollment
  async cancel(enrollmentId: string, orgId: string): Promise<Enrollment> {
    const res = await apiClient.delete(`/orgs/${orgId}/enrollments/${enrollmentId}`)
    return res.data
  },

  // Get enrollments for a course
  async getCourseEnrollments(
    courseId: string,
    orgId: string,
    filter: EnrollmentFilterDto = {},
  ): Promise<Enrollment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/course/${courseId}`, { params: filter })
    return res.data
  },

  // Get enrollments for a specific user (admin)
  async getUserEnrollments(
    userId: string,
    orgId: string,
    filter: EnrollmentFilterDto = {},
  ): Promise<Enrollment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/user/${userId}`, { params: filter })
    return res.data
  },

  // Get my own enrollments
  async getMyEnrollments(orgId: string, filter: EnrollmentFilterDto = {}): Promise<Enrollment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/my/enrollments`, { params: filter })
    return res.data
  },

  // Get course enrollment statistics
  async getCourseStats(courseId: string, orgId: string): Promise<EnrollmentStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/course/${courseId}/statistics`)
    return res.data
  },

  // Bulk enroll users
  async bulkEnroll(orgId: string, dto: BulkEnrollmentDto): Promise<{
    success: number
    failed: number
    errors: { userId: string; error: string }[]
  }> {
    const res = await apiClient.post(`/orgs/${orgId}/enrollments/bulk`, dto)
    return res.data
  },

  // Transfer enrollment to another user
  async transfer(enrollmentId: string, orgId: string, dto: TransferEnrollmentDto): Promise<Enrollment> {
    const res = await apiClient.patch(`/orgs/${orgId}/enrollments/${enrollmentId}/transfer`, dto)
    return res.data
  },

  // Mark enrollment complete
  async complete(enrollmentId: string, orgId: string): Promise<Enrollment> {
    const res = await apiClient.post(`/orgs/${orgId}/enrollments/${enrollmentId}/complete`)
    return res.data
  },

  // Unmark enrollment complete
  async uncomplete(enrollmentId: string, orgId: string): Promise<Enrollment> {
    const res = await apiClient.delete(`/orgs/${orgId}/enrollments/${enrollmentId}/complete`)
    return res.data
  },

  // Get detailed enrollment progress
  async getProgress(enrollmentId: string, orgId: string): Promise<any> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/${enrollmentId}/progress`)
    return res.data
  },

  // Update last accessed
  async updateLastAccessed(enrollmentId: string, orgId: string): Promise<void> {
    await apiClient.put(`/orgs/${orgId}/enrollments/${enrollmentId}/last-accessed`)
  },

  // Platform-wide statistics
  async getPlatformStats(orgId: string, filter: EnrollmentFilterDto = {}): Promise<EnrollmentStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/enrollments/platform/statistics`, { params: filter })
    return res.data
  },

  async enrollWithWallet(courseId: string): Promise<Enrollment> {
    const res = await apiClient.post(`/courses/public/${courseId}/enroll/wallet`);
    return res.data;
  },

  async initializeCoursePayment(courseId: string): Promise<{ authorizationUrl: string; reference: string }> {
    const res = await apiClient.post(`/courses/public/${courseId}/payment/initialize`);
    return res.data;
  },

  async getMyGlobalEnrollments(): Promise<Enrollment[]> {
    const res = await apiClient.get(`/enrollments/me`);
    return res.data;
  }
}
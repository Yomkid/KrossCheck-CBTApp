import apiClient from '@/lib/api/client'

// ── Enums ──────────────────────────────────────────────────────────────────

export enum CourseStatus {
  DRAFT = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED = 'ARCHIVED',
}

export enum CourseLevel {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
  EXPERT = 'EXPERT',
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface CourseInstructor {
  id: string
  userId: string
  role?: string
  user?: {
    id: string
    firstName: string
    lastName: string
    email: string
  }
}

export interface CourseCategory {
  id: string
  name: string
}

export interface CourseTag {
  id: string
  name: string
}

export interface Course {
  id: string
  orgId: string
  title: string
  description?: string
  thumbnail?: string
  level?: CourseLevel
  duration?: number
  price?: number
  status: CourseStatus
  isFeatured: boolean
  isPrivate: boolean
  enrollmentLimit?: number
  accessDuration?: number
  certificateId?: string
  finalExamId?: string
  currentEnrollments: number
  totalLessons: number
  totalDuration: number
  averageRating?: number
  totalReviews: number
  publishedAt?: string | null
  createdAt: string
  updatedAt: string
  categories: CourseCategory[]
  tags: CourseTag[]
  instructors: CourseInstructor[]
}

export interface CourseStatistics {
  courseId: string
  title: string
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

export interface CourseProgress {
  courseId: string
  userId: string
  progress: number
  completedLessons: number
  totalLessons: number
  lastAccessedAt?: string
}

export interface CreateCourseDto {
  title: string
  description?: string
  thumbnail?: string
  level?: CourseLevel
  duration?: number
  price?: number
  status?: CourseStatus
  certificateId?: string
  finalExamId?: string
  isFeatured?: boolean
  isPrivate?: boolean
  enrollmentLimit?: number
  accessDuration?: number
  categoryIds?: string[]
  tagIds?: string[]
}

export interface UpdateCourseDto extends Partial<CreateCourseDto> {}

export interface CourseFilterDto {
  search?: string
  status?: string
  level?: string
  featured?: boolean
  private?: boolean
  minPrice?: number
  maxPrice?: number
  categoryId?: string
  tagId?: string
  instructorId?: string
  page?: number
  limit?: number
}

export interface AddInstructorDto {
  userId: string
  role?: string
}

export interface PaginatedCourses {
  items: Course[]
  total: number
  page: number
  limit: number
  totalPages: number
}

// ── Service ────────────────────────────────────────────────────────────────

export const coursesService = {
  // List courses for an org
  async list(orgId: string, query: CourseFilterDto = {}): Promise<PaginatedCourses> {
    const res = await apiClient.get(`/orgs/${orgId}/courses`, { params: query })
    return res.data
  },

  // Create a course
  async create(orgId: string, dto: CreateCourseDto): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses`, dto)
    return res.data
  },

  // Get one course
  async getOne(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}`)
    return res.data
  },

  // Update a course
  async update(courseId: string, orgId: string, dto: UpdateCourseDto): Promise<Course> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}`, dto)
    return res.data
  },

  // Delete a course
  async remove(courseId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}`)
  },

  // Publish a course
  async publish(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/publish`)
    return res.data
  },

  // Duplicate a course
  async duplicate(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/duplicate`)
    return res.data
  },

  // Get course progress (for current user)
  async getProgress(courseId: string, orgId: string): Promise<CourseProgress> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/progress`)
    return res.data
  },

  // Get course statistics (admin)
  async getStatistics(courseId: string, orgId: string): Promise<CourseStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/statistics`)
    return res.data
  },

  // Add instructor to course
  async addInstructor(courseId: string, orgId: string, dto: AddInstructorDto): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/instructors`, dto)
    return res.data
  },

  // Remove instructor from course
  async removeInstructor(courseId: string, orgId: string, instructorId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}/instructors/${instructorId}`)
  },
}
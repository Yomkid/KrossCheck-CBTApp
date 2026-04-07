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

export interface OrgMember {
  id: string;
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  orgRole: string;
  joinedAt: string;
}

export interface AvailableRole {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}

export interface CourseInstructor {
  id: string;
  courseId: string;
  userId: string;
  roleId: string;
  roleName: string;
  assignedAt: string;
  user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
}

export interface SearchMembersResponse {
  data: OrgMember[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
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
  subtitle?: string                    // NEW
  description?: string
  thumbnail?: string
  videoPreviewUrl?: string             // NEW
  level?: CourseLevel
  duration?: number
  estimatedHours?: number              // NEW
  price?: number
  status: CourseStatus
  isFeatured: boolean
  isPrivate: boolean
  language: string                     // NEW (default: 'en')
  targetAudience?: string              // NEW
  learningObjectives?: string[]        // NEW
  requirements?: string[]              // NEW
  hasDiscussions: boolean              // NEW (default: true)
  hasQA: boolean                       // NEW (default: true)
  hasCertificate: boolean              // NEW (default: false)
  hasDownloadables: boolean            // NEW (default: false)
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
  // Core fields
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

  // NEW: Metadata fields
  language?: string                     // default: 'en'
  subtitle?: string
  learningObjectives?: string[]         // stored as JSON array
  requirements?: string[]               // stored as JSON array
  targetAudience?: string
  videoPreviewUrl?: string
  estimatedHours?: number

  // NEW: Feature flags
  hasDiscussions?: boolean               // default: true
  hasQA?: boolean                        // default: true
  hasCertificate?: boolean               // default: false
  hasDownloadables?: boolean             // default: false
}

export interface UpdateCourseDto extends Partial<CreateCourseDto> { }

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
  // NEW: filter by feature flags
  hasCertificate?: boolean
  language?: string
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

export interface CourseReview {
  id: string;
  courseId: string;
  userId: string;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    avatar: string | null;
  };
}

export interface ReviewStatistics {
  averageRating: number | null;
  totalReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  userReviewed: boolean;
  userRating: number | null;
}

export interface PaginatedReviews {
  data: CourseReview[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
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

  // Search organization members
  async searchMembers(orgId: string, search: string, page: number = 1, limit: number = 20): Promise<SearchMembersResponse> {
    const res = await apiClient.get(`/orgs/${orgId}/members/search`, {
      params: { search, page, limit }
    });
    return res.data;
  },

  // Get available roles for course instructors
  // async getAvailableRoles(orgId: string): Promise<AvailableRole[]> {
  //   const res = await apiClient.get(`/orgs/${orgId}/courses/available-roles`);
  //   return res.data;
  // },

  async getAvailableRoles(courseId: string, orgId: string): Promise<AvailableRole[]> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/instructors/available-roles`);
    return res.data;
  },

  // Get course instructors
  async getCourseInstructors(courseId: string, orgId: string): Promise<CourseInstructor[]> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/instructors`);
    return res.data;
  },

  // Add instructor to course
  async addCourseInstructor(courseId: string, orgId: string, userId: string, roleId: string): Promise<CourseInstructor> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/instructors`, { userId, roleId });
    return res.data;
  },

  // Update instructor role
  async updateCourseInstructorRole(courseId: string, orgId: string, userId: string, roleId: string): Promise<CourseInstructor> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}/instructors/${userId}`, { roleId });
    return res.data;
  },

  // Remove instructor from course
  async removeCourseInstructor(courseId: string, orgId: string, userId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}/instructors/${userId}`);
  },

  // Get course reviews
  async getCourseReviews(courseId: string, orgId: string, params?: {
    page?: number;
    limit?: number;
    rating?: number;
    sort?: string;
  }): Promise<PaginatedReviews> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/reviews`, { params });
    return res.data;
  },

  // Get review statistics
  async getReviewStatistics(courseId: string, orgId: string): Promise<ReviewStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/reviews/statistics`);
    return res.data;
  },

  // Create a review
  async createReview(courseId: string, orgId: string, data: { rating: number; comment?: string }): Promise<CourseReview> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/reviews`, data);
    return res.data;
  },

  // Update a review
  async updateReview(courseId: string, orgId: string, data: { rating?: number; comment?: string }): Promise<CourseReview> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}/reviews`, data);
    return res.data;
  },

  // Delete a review
  async deleteReview(courseId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}/reviews`);
  },
}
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
  roleName: string;  // This comes from the role relation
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
  subtitle?: string
  description?: string
  thumbnail?: string
  videoPreviewUrl?: string
  level?: CourseLevel
  duration?: number
  estimatedHours?: number
  price?: number
  status: CourseStatus
  isFeatured: boolean
  isPrivate: boolean
  language: string
  targetAudience?: string
  learningObjectives?: string[]
  requirements?: string[]
  hasDiscussions: boolean
  hasQA: boolean
  hasCertificate: boolean
  hasDownloadables: boolean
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
  instructors: CourseInstructor[]  // Uses CourseInstructor interface above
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

// export interface CourseProgress {
//   courseId: string
//   userId: string
//   progress: number
//   completedLessons: number
//   totalLessons: number
//   lastAccessedAt?: string
// }

// Update the CourseProgress interface in courses.service.ts
export interface CourseProgress {
  courseId: string;
  userId: string;
  progress: number;
  completedLessons: number;
  totalLessons: number;
  enrollmentStatus: string;
  startedAt: string;
  completedAt: string | null;
  modules: Array<{
    id: string;
    title: string;
    lessons: Array<{
      id: string;
      title: string;
      completed: boolean;
    }>;
  }>;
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
  language?: string
  subtitle?: string
  learningObjectives?: string[]
  requirements?: string[]
  targetAudience?: string
  videoPreviewUrl?: string
  estimatedHours?: number
  hasDiscussions?: boolean
  hasQA?: boolean
  hasCertificate?: boolean
  hasDownloadables?: boolean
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
  hasCertificate?: boolean
  language?: string
  page?: number
  limit?: number
}

export interface AddInstructorDto {
  userId: string
  roleId: string  // Changed from role to roleId
}

export interface PaginatedCourses {
  data: Course[]  // Change from 'items' to 'data'
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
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
  async list(orgId: string, query: CourseFilterDto = {}): Promise<PaginatedCourses> {
    const res = await apiClient.get(`/orgs/${orgId}/courses`, { params: query })
    return res.data
  },

  async create(orgId: string, dto: CreateCourseDto): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses`, dto)
    return res.data
  },

  async getOne(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}`)
    return res.data
  },

  async update(courseId: string, orgId: string, dto: UpdateCourseDto): Promise<Course> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}`, dto)
    return res.data
  },

  async remove(courseId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}`)
  },

  async publish(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/publish`)
    return res.data
  },

  async duplicate(courseId: string, orgId: string): Promise<Course> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/duplicate`)
    return res.data
  },

  async getProgress(courseId: string, orgId: string): Promise<CourseProgress> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/progress`)
    return res.data
  },

  async getStatistics(courseId: string, orgId: string): Promise<CourseStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/statistics`)
    return res.data
  },

  async searchMembers(orgId: string, search: string, page: number = 1, limit: number = 20): Promise<SearchMembersResponse> {
    const res = await apiClient.get(`/orgs/${orgId}/members/search`, {
      params: { search, page, limit }
    });
    return res.data;
  },

  async getAvailableRoles(courseId: string, orgId: string): Promise<AvailableRole[]> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/instructors/available-roles`);
    return res.data;
  },

  async getCourseInstructors(courseId: string, orgId: string): Promise<CourseInstructor[]> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/instructors`);
    return res.data;
  },

  async addCourseInstructor(courseId: string, orgId: string, userId: string, roleId: string): Promise<CourseInstructor> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/instructors`, { userId, roleId });
    return res.data;
  },

  async updateCourseInstructorRole(courseId: string, orgId: string, userId: string, roleId: string): Promise<CourseInstructor> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}/instructors/${userId}`, { roleId });
    return res.data;
  },

  async removeCourseInstructor(courseId: string, orgId: string, userId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}/instructors/${userId}`);
  },

  async getCourseReviews(courseId: string, orgId: string, params?: {
    page?: number;
    limit?: number;
    rating?: number;
    sort?: string;
  }): Promise<PaginatedReviews> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/reviews`, { params });
    return res.data;
  },

  async getReviewStatistics(courseId: string, orgId: string): Promise<ReviewStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/courses/${courseId}/reviews/statistics`);
    return res.data;
  },

  async createReview(courseId: string, orgId: string, data: { rating: number; comment?: string }): Promise<CourseReview> {
    const res = await apiClient.post(`/orgs/${orgId}/courses/${courseId}/reviews`, data);
    return res.data;
  },

  async updateReview(courseId: string, orgId: string, data: { rating?: number; comment?: string }): Promise<CourseReview> {
    const res = await apiClient.put(`/orgs/${orgId}/courses/${courseId}/reviews`, data);
    return res.data;
  },

  async deleteReview(courseId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/courses/${courseId}/reviews`);
  },
}
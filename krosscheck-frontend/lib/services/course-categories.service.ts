// lib/services/course-categories.service.ts
import apiClient from '@/lib/api/client'

// ── Types ──────────────────────────────────────────────────────────────────

export interface CourseCategory {
  id: string
  name: string
  slug: string
  description?: string
  parentId?: string
  icon?: string
  order: number
  isActive: boolean
  courseCount: number
  createdAt: string
  updatedAt: string
  children?: CourseCategory[]
  parent?: CourseCategory
  courses?: CourseCategoryCourse[]
}

export interface CourseCategoryCourse {
  id: string
  title: string
  slug: string
  thumbnail?: string
  price?: number
  status: string
  averageRating?: number
  totalStudents: number
  level?: string
  duration?: number
}

export interface CategoryTreeItem {
  id: string
  name: string
  slug: string
  description?: string
  icon?: string
  order: number
  isActive: boolean
  courseCount: number
  children: CategoryTreeItem[]
}

export interface CreateCategoryDto {
  name: string
  slug: string
  description?: string
  parentId?: string
  icon?: string
  order?: number
  isActive?: boolean
}

export interface UpdateCategoryDto extends Partial<CreateCategoryDto> {}

export interface CategoryFilterDto {
  isActive?: boolean
  rootOnly?: boolean
  parentId?: string
  search?: string
  page?: number
  limit?: number
}

export interface PaginatedCategories {
  data: CourseCategory[]
  meta: {
    total: number
    page: number
    limit: number
    totalPages: number
  }
}

export interface ReorderCategoriesDto {
  items: { id: string; order: number }[]
}

export interface AssignCoursesDto {
  courseIds: string[]
}

// ── Service ────────────────────────────────────────────────────────────────

export const courseCategoriesService = {
  // ============= ORG-SPECIFIC METHODS =============

  /** Create a new category in an organization */
  async create(orgId: string, dto: CreateCategoryDto): Promise<CourseCategory> {
    const res = await apiClient.post(`/orgs/${orgId}/course-categories`, dto)
    return res.data
  },

  /** List all categories in an organization */
  async list(orgId: string, query: CategoryFilterDto = {}): Promise<PaginatedCategories> {
    const res = await apiClient.get(`/orgs/${orgId}/course-categories`, { params: query })
    return res.data
  },

  /** Get hierarchical category tree for an org */
  async getTree(orgId: string): Promise<CategoryTreeItem[]> {
    const res = await apiClient.get(`/orgs/${orgId}/course-categories/tree`)
    return res.data
  },

  /** Get a single category with its courses */
  async getOne(categoryId: string, orgId: string): Promise<CourseCategory> {
    const res = await apiClient.get(`/orgs/${orgId}/course-categories/${categoryId}`)
    return res.data
  },

  /** Update a category */
  async update(categoryId: string, orgId: string, dto: UpdateCategoryDto): Promise<CourseCategory> {
    const res = await apiClient.put(`/orgs/${orgId}/course-categories/${categoryId}`, dto)
    return res.data
  },

  /** Delete a category */
  async remove(categoryId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/course-categories/${categoryId}`)
  },

  /** Reorder categories */
  async reorder(orgId: string, items: { id: string; order: number }[]): Promise<void> {
    await apiClient.put(`/orgs/${orgId}/course-categories/reorder`, { items })
  },

  /** Assign courses to a category */
  async assignCourses(categoryId: string, orgId: string, courseIds: string[]): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/course-categories/${categoryId}/courses`, { courseIds })
  },

  /** Remove a course from a category */
  async removeCourse(categoryId: string, orgId: string, courseId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/course-categories/${categoryId}/courses/${courseId}`)
  },

  // ============= PUBLIC METHODS (Marketplace) =============

  /** Get all active public categories */
  async listPublic(): Promise<CategoryTreeItem[]> {
    const res = await apiClient.get('/categories')
    return res.data
  },

  /** Get full public category tree */
  async getPublicTree(): Promise<CategoryTreeItem[]> {
    const res = await apiClient.get('/categories/tree')
    return res.data
  },

  /** Get category by slug with published courses */
  async getBySlug(slug: string): Promise<CourseCategory> {
    const res = await apiClient.get(`/categories/${slug}`)
    return res.data
  },

  // ============= HELPER METHODS =============

  /**
   * Safe method to get category details — tries org route first, then public.
   * Useful for pages that can be accessed both inside and outside an org context.
   */
  async safeGetBySlug(slug: string, orgId?: string): Promise<CourseCategory> {
    try {
      if (orgId) {
        try {
          // Try org-scoped first
          const res = await apiClient.get(`/orgs/${orgId}/course-categories`)
          const { data } = res.data as PaginatedCategories
          const found = data.find((c) => c.slug === slug)
          if (found) return found
        } catch (error: any) {
          if (error.response?.status !== 404 && error.response?.status !== 403) {
            throw error
          }
        }
      }
      // Fall back to public route
      return await this.getBySlug(slug)
    } catch (error) {
      console.error('Error in safeGetBySlug:', error)
      throw error
    }
  },

  /**
   * Get a flat list of all category names/IDs for dropdowns/selectors.
   * Useful for course creation forms.
   */
  async getSelectList(orgId: string): Promise<{ id: string; name: string; slug: string }[]> {
    const res = await apiClient.get(`/orgs/${orgId}/course-categories`, {
      params: { isActive: true, limit: 200 },
    })
    const { data } = res.data as PaginatedCategories
    return data.map((c) => ({ id: c.id, name: c.name, slug: c.slug }))
  },

  /**
   * Bulk-create categories from an array.
   * Useful for seeding or importing.
   */
  async bulkCreate(orgId: string, dtos: CreateCategoryDto[]): Promise<CourseCategory[]> {
    const results: CourseCategory[] = []
    for (const dto of dtos) {
      const category = await this.create(orgId, dto)
      results.push(category)
    }
    return results
  },
}
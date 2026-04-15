import apiClient from '@/lib/api/client'

export enum ModuleType {
  CONTENT    = 'CONTENT',
  EXAM       = 'EXAM',
  ASSIGNMENT = 'ASSIGNMENT',
  PRACTICE   = 'PRACTICE',
  PROJECT    = 'PROJECT',
}

export interface CourseModule {
  id: string
  title: string
  description?: string
  slug?: string
  courseId: string
  type?: ModuleType
  order: number
  date?: string
  duration?: number
  isOptional: boolean
  isPublished: boolean
  unlockAfterDays?: number
  examId?: string
  createdAt: string
  updatedAt: string
  course?: { id: string; title: string }
  exam?: any
  lessons?: any[]
  assignments?: any[]
  quizzes?: any[]
  // stats from enrichModuleWithStats
  lessonCount: number
  assignmentCount: number
  quizCount: number
  completedLessons: number
  totalLessons: number
  progress: number
}

export interface ModuleStatistics {
  moduleId: string
  title: string
  totalStudents: number
  completedStudents: number
  completionRate: number
  averageTimeSpent: number
  averageScore?: number | null
  engagementRate: number
  totalViews: number
  lessonCount: number
  assignmentCount: number
  quizCount: number
}

export interface CreateModuleDto {
  title: string
  courseId: string
  description?: string
  type?: ModuleType
  date?: string
  duration?: number
  isOptional?: boolean
  unlockAfterDays?: number
  examId?: string
  prerequisites?: string[]
}

export interface UpdateModuleDto {
  id: string
  title?: string
  description?: string
  type?: ModuleType
  date?: string
  duration?: number
  isOptional?: boolean
  isPublished?: boolean
  unlockAfterDays?: number
  examId?: string
}

export interface ModuleFilterDto {
  courseId?: string
  published?: boolean
  optional?: boolean
  type?: ModuleType
  search?: string
}

export const modulesService = {
  // ============= ORG-SPECIFIC METHODS =============

  // List modules (optionally filtered by courseId)
  async list(orgId: string, filter: ModuleFilterDto = {}): Promise<CourseModule[]> {
    const res = await apiClient.get(`/orgs/${orgId}/modules`, { params: filter })
    return res.data
  },

  // Get modules for a specific course
  async getCourseModules(courseId: string, orgId: string): Promise<CourseModule[]> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/course/${courseId}`)
    return res.data
  },

  // Get one module
  async getOne(moduleId: string, orgId: string): Promise<CourseModule> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/${moduleId}`)
    return res.data
  },

  // Create a module
  async create(orgId: string, dto: CreateModuleDto): Promise<CourseModule> {
    const res = await apiClient.post(`/orgs/${orgId}/modules`, dto)
    return res.data
  },

  // Update a module
  async update(moduleId: string, orgId: string, dto: Partial<UpdateModuleDto>): Promise<CourseModule> {
    const res = await apiClient.put(`/orgs/${orgId}/modules/${moduleId}`, dto)
    return res.data
  },

  // Delete a module
  async remove(moduleId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/modules/${moduleId}`)
  },

  // Publish a module
  async publish(moduleId: string, orgId: string): Promise<CourseModule> {
    const res = await apiClient.post(`/orgs/${orgId}/modules/${moduleId}/publish`)
    return res.data
  },

  // Unpublish a module
  async unpublish(moduleId: string, orgId: string): Promise<CourseModule> {
    const res = await apiClient.post(`/orgs/${orgId}/modules/${moduleId}/unpublish`)
    return res.data
  },

  // Reorder modules in a course
  async reorder(courseId: string, orgId: string, moduleIds: string[]): Promise<void> {
    await apiClient.put(`/orgs/${orgId}/modules/course/${courseId}/order`, { moduleIds })
  },

  // Get module statistics
  async getStatistics(moduleId: string, orgId: string): Promise<ModuleStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/${moduleId}/statistics`)
    return res.data
  },

  // Get lessons in a module
  async getLessons(moduleId: string, orgId: string): Promise<any[]> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/${moduleId}/lessons`)
    return res.data
  },

  // Get assignments in a module
  async getAssignments(moduleId: string, orgId: string): Promise<any[]> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/${moduleId}/assignments`)
    return res.data
  },

  // Get quizzes in a module
  async getQuizzes(moduleId: string, orgId: string): Promise<any[]> {
    const res = await apiClient.get(`/orgs/${orgId}/modules/${moduleId}/quizzes`)
    return res.data
  },

  // Bulk update modules
  async bulkUpdate(orgId: string, modules: UpdateModuleDto[], publishAll?: boolean): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/modules/bulk-update`, { modules, publishAll })
  },

  // ============= PUBLIC METHODS (No org required) =============

  // Get modules for a public course (no orgId needed)
  async getPublicCourseModules(courseId: string): Promise<CourseModule[]> {
    const res = await apiClient.get(`/public/modules/course/${courseId}`)
    return res.data
  },

  // Get a public module (no orgId needed)
  async getPublicModule(moduleId: string): Promise<CourseModule> {
    const res = await apiClient.get(`/public/modules/${moduleId}`)
    return res.data
  },

  // ============= HELPER METHODS =============

  // Safe method that tries org route first, falls back to public
  async safeGetCourseModules(courseId: string, orgId?: string): Promise<CourseModule[]> {
    try {
      if (orgId) {
        try {
          return await this.getCourseModules(courseId, orgId)
        } catch (error: any) {
          // If not found in org (403/404), try public
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.getPublicCourseModules(courseId)
          }
          throw error
        }
      }
      // No orgId, go directly to public
      return await this.getPublicCourseModules(courseId)
    } catch (error) {
      console.error('Error fetching modules:', error)
      return []
    }
  },

  // Safe method for getting a single module
  async safeGetOne(moduleId: string, orgId?: string): Promise<CourseModule | null> {
    try {
      if (orgId) {
        try {
          return await this.getOne(moduleId, orgId)
        } catch (error: any) {
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.getPublicModule(moduleId)
          }
          throw error
        }
      }
      return await this.getPublicModule(moduleId)
    } catch (error) {
      console.error('Error fetching module:', error)
      return null
    }
  }
}
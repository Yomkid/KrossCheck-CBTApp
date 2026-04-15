import apiClient from '@/lib/api/client'

export enum LessonType {
  VIDEO = 'VIDEO',
  TEXT = 'TEXT',
  QUIZ = 'QUIZ',
  EXAM = 'EXAM',
  ASSIGNMENT = 'ASSIGNMENT',
  LINK = 'LINK',
  LIVE_SESSION = 'LIVE_SESSION',
}

export enum VideoProvider {
  YOUTUBE = 'YOUTUBE',
  VIMEO = 'VIMEO',
  WISTIA = 'WISTIA',
  CUSTOM = 'CUSTOM',
}

export enum CompletionCriteria {
  VIDEO_COMPLETE = 'VIDEO_COMPLETE',
  TIME_SPENT = 'TIME_SPENT',
  MANUAL = 'MANUAL',
  QUIZ_PASS = 'QUIZ_PASS',
  EXAM_PASS = 'EXAM_PASS',
}

export interface Lesson {
  id: string
  title: string
  description?: string
  type: LessonType
  moduleId: string
  order: number
  duration?: number
  videoDuration?: number
  videoUrl?: string
  videoProvider?: VideoProvider
  contentId?: string
  examId?: string
  linkUrl?: string
  isOptional: boolean
  isPublished: boolean
  allowDownload: boolean
  allowPreview: boolean
  completionCriteria?: CompletionCriteria
  minWatchPercentage?: number
  requiredTime?: number
  passingScore?: number
  createdAt: string
  updatedAt: string
  attachments?: any[]
  content?: any
  exam?: any
  progress?: {
    completed: boolean
    completedAt?: string
    currentTime?: number
    percentage?: number
  }
}

export interface LessonProgress {
  lessonId: string
  completed: boolean
  completedAt?: string
  currentTime?: number
  percentage?: number
  viewCount: number
  totalDuration: number
  completedDuration: number
}

export interface CreateLessonDto {
  title: string
  moduleId: string
  type: LessonType
  description?: string
  contentId?: string
  examId?: string
  linkUrl?: string
  videoUrl?: string
  videoProvider?: VideoProvider
  videoDuration?: number
  duration?: number
  isOptional?: boolean
  allowDownload?: boolean
  allowPreview?: boolean
  completionCriteria?: CompletionCriteria
  minWatchPercentage?: number
  requiredTime?: number
  passingScore?: number
  attachments?: string[]
}

export interface UpdateLessonDto extends Partial<CreateLessonDto> {
  isPublished?: boolean
}

export interface LessonFilterDto {
  moduleId?: string
  courseId?: string
  published?: boolean
  optional?: boolean
  type?: LessonType
  search?: string
}

export interface TrackProgressDto {
  currentTime?: number
  completed?: boolean
  percentage?: number
}

export const lessonsService = {
  // List lessons
  async list(orgId: string, filter: LessonFilterDto = {}): Promise<Lesson[]> {
    const res = await apiClient.get(`/orgs/${orgId}/lessons`, { params: filter })
    return res.data
  },

  // Get lessons for a module
  async getModuleLessons(moduleId: string, orgId: string): Promise<Lesson[]> {
    const res = await apiClient.get(`/orgs/${orgId}/lessons/module/${moduleId}`)
    return res.data
  },

  // Get one lesson
  async getOne(lessonId: string, orgId: string): Promise<Lesson> {
    const res = await apiClient.get(`/orgs/${orgId}/lessons/${lessonId}`)
    return res.data
  },

  // Create a lesson
  async create(orgId: string, dto: CreateLessonDto): Promise<Lesson> {
    const res = await apiClient.post(`/orgs/${orgId}/lessons`, dto)
    return res.data
  },

  // Update a lesson
  async update(lessonId: string, orgId: string, dto: UpdateLessonDto): Promise<Lesson> {
    const res = await apiClient.put(`/orgs/${orgId}/lessons/${lessonId}`, dto)
    return res.data
  },

  // Delete a lesson
  async remove(lessonId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/lessons/${lessonId}`)
  },

  // Reorder lessons in a module
  async reorder(moduleId: string, orgId: string, lessonIds: string[]): Promise<void> {
    await apiClient.put(`/orgs/${orgId}/lessons/module/${moduleId}/order`, { lessonIds })
  },

  // Track lesson progress
  async trackProgress(lessonId: string, dto: TrackProgressDto): Promise<LessonProgress> {
    const res = await apiClient.post(`/orgs/${lessonId}/lessons/${lessonId}/progress`, dto)
    return res.data
  },

  // Get lesson progress
  async getProgress(lessonId: string): Promise<LessonProgress> {
    const res = await apiClient.get(`/lessons/${lessonId}/progress`)
    return res.data
  },

  // Mark lesson complete
  async markComplete(lessonId: string): Promise<void> {
    await apiClient.post(`/lessons/${lessonId}/complete`)
  },

  // Unmark lesson complete
  async unmarkComplete(lessonId: string): Promise<void> {
    await apiClient.delete(`/lessons/${lessonId}/complete`)
  },

  // Get course lesson stats
  async getCourseLessonStats(courseId: string, orgId: string): Promise<any> {
    const res = await apiClient.get(`/orgs/${orgId}/lessons/course/${courseId}/stats`)
    return res.data
  },

  // Bulk update lessons
  async bulkUpdate(orgId: string, lessons: any[], publishAll?: boolean): Promise<void> {
    await apiClient.post(`/orgs/${orgId}/lessons/bulk-update`, { lessons, publishAll })
  },


  // ============= PUBLIC METHODS =============

  // Get lessons for a public module
  async getPublicModuleLessons(moduleId: string): Promise<any[]> {
    const res = await apiClient.get(`/public/lessons/module/${moduleId}`)
    return res.data
  },

  // Get a public lesson
  async getPublicLesson(lessonId: string): Promise<any> {
    const res = await apiClient.get(`/public/lessons/${lessonId}`)
    return res.data
  },
}
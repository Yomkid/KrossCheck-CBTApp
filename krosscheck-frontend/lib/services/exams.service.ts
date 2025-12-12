// lib/services/exams.service.ts
import apiClient from '@/lib/api/client'
import { saveAs } from 'file-saver'

export interface Exam {
  questionCount: number
  id: string
  orgId: string
  title: string
  description: string
  duration: number
  passingScore: number
  maxAttempts: number
  status: string
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  isPublic?: boolean
}

export const examsService = {
  // ============= ORG-SPECIFIC METHODS =============
  
  // List org exams
  async list(orgId: string, query: any = {}) {
    const res = await apiClient.get(`/orgs/${orgId}/exams`, { params: query })
    return res.data
  },

  // Create org exam
  async create(orgId: string, dto: any) {
    const res = await apiClient.post(`/orgs/${orgId}/exams`, dto)
    return res.data
  },

  // Get org exam
  async getOne(examId: string, orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/${examId}`)
    return res.data
  },

  // Update org exam
  async update(examId: string, orgId: string, dto: any) {
    const res = await apiClient.patch(`/orgs/${orgId}/exams/${examId}`, dto)
    return res.data
  },

  // Delete org exam
  async remove(examId: string, orgId: string) {
    const res = await apiClient.delete(`/orgs/${orgId}/exams/${examId}`)
    return res.data
  },

  // Bulk upload JSON to org
  async bulkUploadJson(orgId: string, dto: any) {
    const res = await apiClient.post(`/orgs/${orgId}/exams/bulk`, dto)
    return res.data
  },

  // Bulk upload file to org
  async bulkUploadFile(orgId: string, formData: FormData) {
    const res = await apiClient.post(`/orgs/${orgId}/exams/bulk/file`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    return res.data
  },

  // Download template for org
  async downloadTemplateCsv(orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template`, {
      responseType: 'blob',
    })
    saveAs(res.data, 'exam-template.csv')
  },

  async downloadTemplateXlsx(orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template/xlsx`, {
      responseType: 'blob',
    })
    saveAs(res.data, 'exam-template.xlsx')
  },

  // Export org exams
  async exportCsv(orgId: string, query: any = {}) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/export/csv`, {
      params: query,
      responseType: "blob",
    })
    saveAs(res.data, "exams-export.csv")
  },

  async exportXlsx(orgId: string, query: any = {}) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/export/xlsx`, {
      params: query,
      responseType: "blob",
    })
    saveAs(res.data, "exams-export.xlsx")
  },

  // ============= PUBLIC EXAM METHODS =============
  
  // Get public exam (no org required)
  async getPublicExam(examId: string) {
    const res = await apiClient.get(`/exams/${examId}`)
    return res.data
  },

  // List public exams (no org required)
  async listPublicExams(query: any = {}) {
    const res = await apiClient.get(`/exams`, { params: query })
    return res.data
  },

  // ============= HELPER METHODS =============
  
  // Safe method to get exam - tries org route first, then public
  async safeGetOne(examId: string, orgId?: string) {
    try {
      if (orgId) {
        try {
          return await this.getOne(examId, orgId)
        } catch (error: any) {
          // If org route fails (404 or 403), try public route
          if (error.response?.status === 404 || error.response?.status === 403) {
            return await this.getPublicExam(examId)
          }
          throw error
        }
      }
      // If no orgId, use public route
      return await this.getPublicExam(examId)
    } catch (error) {
      console.error('Error in safeGetOne:', error)
      throw error
    }
  },

  // Determine which route to use for an exam
  async getExamRoute(examId: string, orgId?: string): Promise<{ usePublicRoute: boolean; exam?: Exam }> {
    try {
      // If no orgId provided, definitely use public route
      if (!orgId) {
        try {
          const publicExam = await this.getPublicExam(examId)
          return { usePublicRoute: true, exam: publicExam }
        } catch (error) {
          throw new Error('Exam not found')
        }
      }

      // If orgId provided, try org route first
      try {
        const orgExam = await this.getOne(examId, orgId)
        return { usePublicRoute: false, exam: orgExam }
      } catch (error: any) {
        // If org route fails with 404/403, try public route
        if (error.response?.status === 404 || error.response?.status === 403) {
          try {
            const publicExam = await this.getPublicExam(examId)
            return { usePublicRoute: true, exam: publicExam }
          } catch (publicError) {
            throw new Error('Exam not found')
          }
        }
        throw error
      }
    } catch (error) {
      console.error('Error getting exam route:', error)
      throw error
    }
  }
}
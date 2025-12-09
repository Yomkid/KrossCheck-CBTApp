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
  isPublic?: boolean // ✅ Add this field
}

export const examsService = {
 // ✅ UPDATED: orgId is now optional
  async create(orgId: string, dto: any) {
    const res = await apiClient.post(`/orgs/${orgId}/exams`, dto)
    return res.data
  },
  // async create(examId: string, dto: any, orgId?: string) {
  //   if (orgId) {
  //     const res = await apiClient.post(`/orgs/${orgId}/exams`, dto)
  //     return res.data
  //   }
  // },
  // async create(examId: string, dto: any, orgId?: string) {
  //   if (orgId) {
  //     const res = await apiClient.post(`/orgs/${orgId}/exams`, dto)
  //     return res.data
  //   } else {
  //     const res = await apiClient.post(`/exams`, dto)
  //     return res.data
  //   }
  // },


  // ✅ UPDATED: orgId is now optional and comes after examId where applicable
  async list(orgId?: string, query: any = {}) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams`, { params: query })
      return res.data
    } else {
      const res = await apiClient.get(`/exams`, { params: query })
      return res.data
    }
  },

  // ✅ UPDATED: examId first, orgId optional
  async getOne(examId: string, orgId?: string) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams/${examId}`)
      return res.data
    } else {
      const res = await apiClient.get(`/exams/${examId}`)
      return res.data
    }
  },



  // ✅ UPDATED: examId first, orgId optional
  async update(examId: string, dto: any, orgId?: string) {
    if (orgId) {
      const res = await apiClient.patch(`/orgs/${orgId}/exams/${examId}`, dto)
      return res.data
    } else {
      const res = await apiClient.patch(`/exams/${examId}`, dto)
      return res.data
    }
  },

  // ✅ UPDATED: examId first, orgId optional
  async remove(examId: string, orgId?: string) {
    if (orgId) {
      const res = await apiClient.delete(`/orgs/${orgId}/exams/${examId}`)
      return res.data
    } else {
      const res = await apiClient.delete(`/exams/${examId}`)
      return res.data
    }
  },

  // ✅ UPDATED: orgId is now optional
  async bulkUploadJson(examId: string, dto: any, orgId?: string) {
    if (orgId) {
      const res = await apiClient.post(`/orgs/${orgId}/exams/bulk`, dto)
      return res.data
    } else {
      const res = await apiClient.post(`/exams/bulk`, dto)
      return res.data
    }
  },

  // ✅ UPDATED: orgId is now optional
  async bulkUploadFile(examId: string, formData: FormData, orgId?: string) {
    if (orgId) {
      const res = await apiClient.post(`/orgs/${orgId}/exams/bulk/file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      return res.data
    } else {
      const res = await apiClient.post(`/exams/bulk/file`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      })
      return res.data
    }
  },

  // ✅ UPDATED: orgId is now optional
  async downloadTemplateCsv(examId: string, orgId?: string) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template`, {
        responseType: 'blob',
      })
      saveAs(res.data, 'exam-template.csv')
    } else {
      const res = await apiClient.get(`/exams/bulk/template`, {
        responseType: 'blob',
      })
      saveAs(res.data, 'exam-template.csv')
    }
  },

  // ✅ UPDATED: orgId is now optional
  async downloadTemplateXlsx(examId: string, orgId?: string) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template/xlsx`, {
        responseType: 'blob',
      })
      saveAs(res.data, 'exam-template.xlsx')
    } else {
      const res = await apiClient.get(`/exams/bulk/template/xlsx`, {
        responseType: 'blob',
      })
      saveAs(res.data, 'exam-template.xlsx')
    }
  },

  // ✅ UPDATED: orgId is now optional
  async exportCsv(examId: string, query: any = {}, orgId?: string) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams/export/csv`, {
        params: query,
        responseType: "blob",
      })
      saveAs(res.data, "exams-export.csv")
    } else {
      const res = await apiClient.get(`/exams/export/csv`, {
        params: query,
        responseType: "blob",
      })
      saveAs(res.data, "exams-export.csv")
    }
  },

  // ✅ UPDATED: orgId is now optional
  async exportXlsx(examId: string, query: any = {}, orgId?: string) {
    if (orgId) {
      const res = await apiClient.get(`/orgs/${orgId}/exams/export/xlsx`, {
        params: query,
        responseType: "blob",
      })
      saveAs(res.data, "exams-export.xlsx")
    } else {
      const res = await apiClient.get(`/exams/export/xlsx`, {
        params: query,
        responseType: "blob",
      })
      saveAs(res.data, "exams-export.xlsx")
    }
  },

  // ✅ NEW: Safe method to get exam with automatic route detection
  async safeGetOne(examId: string, orgId?: string) {
    try {
      if (orgId) {
        try {
          return await this.getOne(examId, orgId)
        } catch (error: any) {
          // If org route fails, try public route
          if (error.response?.status === 400 || error.response?.status === 404) {
            return await this.getOne(examId, undefined)
          }
          throw error
        }
      }
      // If no orgId, use public route
      return await this.getOne(examId, undefined)
    } catch (error) {
      console.error('Error in safeGetOne:', error)
      throw error
    }
  },

  // ✅ NEW: Check if exam is public and get appropriate route
  async getExamRoute(examId: string, orgId?: string): Promise<{ usePublicRoute: boolean; exam?: Exam }> {
    try {
      // If no orgId provided, definitely use public route
      if (!orgId) {
        try {
          const publicExam = await this.getOne(examId, undefined)
          return { usePublicRoute: true, exam: publicExam }
        } catch (error) {
          throw new Error('Exam not found')
        }
      }

      // If orgId provided, try org route first
      try {
        const orgExam = await this.getOne(examId, orgId)
        return { usePublicRoute: orgExam.isPublic || false, exam: orgExam }
      } catch (error: any) {
        // If org route fails, try public route
        if (error.response?.status === 400 || error.response?.status === 404) {
          try {
            const publicExam = await this.getOne(examId, undefined)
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
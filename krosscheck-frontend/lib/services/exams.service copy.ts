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
}

export const examsService = {
  async list(orgId: string, query: any = {}) {
    const res = await apiClient.get(`/orgs/${orgId}/exams`, { params: query })
    return res.data
  },

  async getOne(orgId: string, examId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/${examId}`)
    return res.data
  },

  async create(orgId: string, dto: any) {
    const res = await apiClient.post(`/orgs/${orgId}/exams`, dto)
    return res.data
  },

  async update(orgId: string, examId: string, dto: any) {
    const res = await apiClient.patch(`/orgs/${orgId}/exams/${examId}`, dto)
    return res.data
  },

  async remove(orgId: string, examId: string) {
    const res = await apiClient.delete(`/orgs/${orgId}/exams/${examId}`)
    return res.data
  },

  async bulkUploadJson(orgId: string, dto: any) {
    const res = await apiClient.post(`/orgs/${orgId}/exams/bulk`, dto)
    return res.data
  },

  async bulkUploadFile(orgId: string, formData: FormData) {
    const res = await apiClient.post(`/orgs/${orgId}/exams/bulk/file`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    })
    return res.data
  },

  // 🔹 New: Download CSV template
  async downloadTemplateCsv(orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template`, {
      responseType: 'blob',
    })
    saveAs(res.data, 'exam-template.csv')
  },

  // 🔹 New: Download XLSX template
  async downloadTemplateXlsx(orgId: string) {
    const res = await apiClient.get(`/orgs/${orgId}/exams/bulk/template/xlsx`, {
      responseType: 'blob',
    })
    saveAs(res.data, 'exam-template.xlsx')
  },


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



}

import apiClient from '@/lib/api/client'
import {
  PastQuestion,
  PastQuestionFilters,
  PastQuestionListResponse,
  PastQuestionSemester,
  PastQuestionStatus,
  PastQuestionSubmission,
} from '@/types/past-question'

type ListParams = {
  search?: string
  institution?: string
  department?: string
  programme?: string
  level?: string
  courseCode?: string
  courseTitle?: string
  semester?: PastQuestionSemester
  examinationYear?: number
  status?: PastQuestionStatus
  page?: number
  limit?: number
}

const normalize = (item: any): PastQuestion => ({
  ...item,
  description: item.description || '',
  questionFileSize:
    typeof item.questionFileSize === 'number'
      ? `${(item.questionFileSize / 1024 / 1024).toFixed(2)} MB`
      : item.questionFileSize || 'â€”',
  year: item.examinationYear,
  subject: item.courseTitle,
  questionFile: '',
  questionPages: 0,
  answers: [],
  linkedExams: [],
  linkedContents: [],
  isPublished: item.status === 'APPROVED',
})

const normalizeList = (response: any): PastQuestionListResponse => ({
  ...response,
  items: (response.items || []).map(normalize),
})

class PastQuestionsService {
  async listPastQuestions(
    params?: ListParams
  ): Promise<{ pastQuestions: PastQuestion[]; total: number; page: number; pages?: number }> {
    const { data } = await apiClient.get('/past-questions', { params })
    const normalized = normalizeList(data)
    return {
      pastQuestions: normalized.items,
      total: normalized.total,
      page: normalized.page,
      pages: normalized.pages,
    }
  }

  async getPastQuestion(idOrSlug: string): Promise<PastQuestion> {
    const { data } = await apiClient.get(`/past-questions/${idOrSlug}`)
    return normalize(data)
  }

  async getFilters(): Promise<PastQuestionFilters> {
    const { data } = await apiClient.get('/past-questions/filters')
    return data
  }

  async createPastQuestion(payload: PastQuestionSubmission, file: File): Promise<PastQuestion> {
    const form = new FormData()
    form.append('file', file)
    Object.entries(payload).forEach(([key, value]) => {
      if (value === undefined || value === null || value === '') return
      form.append(key, Array.isArray(value) ? JSON.stringify(value) : String(value))
    })
    const { data } = await apiClient.post('/past-questions', form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
    return normalize(data)
  }

  async listMine(params?: ListParams): Promise<PastQuestionListResponse> {
    const { data } = await apiClient.get('/past-questions/mine', { params })
    return normalizeList(data)
  }

  async download(id: string, filename = 'past-question.pdf'): Promise<void> {
    const response = await apiClient.get(`/past-questions/${id}/download`, { responseType: 'blob' })
    const url = URL.createObjectURL(response.data)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = filename
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  async getPreviewUrl(id: string): Promise<string> {
    const response = await apiClient.get(`/past-questions/${id}/download`, {
      responseType: 'blob',
    })

    const blob = response.data as Blob

    if (!blob || blob.size < 5) {
      throw new Error('The PDF file is empty or unavailable.')
    }

    const header = new Uint8Array(await blob.slice(0, 5).arrayBuffer())
    const signature = String.fromCharCode(...header)

    if (signature !== '%PDF-') {
      throw new Error('The downloaded file is not a valid PDF.')
    }

    return URL.createObjectURL(blob)
  }

  async preview(id: string): Promise<void> {
    const url = await this.getPreviewUrl(id)
    window.open(url, '_blank', 'noopener,noreferrer')
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
  }

  async requestSolution(id: string): Promise<{ requested: boolean; solutionRequestCount: number }> {
    const { data } = await apiClient.post(`/past-questions/${id}/request-solution`)
    return data
  }

  async report(id: string, reason: string, details?: string) {
    const { data } = await apiClient.post(`/past-questions/${id}/report`, { reason, details })
    return data
  }

  async listForReview(params?: ListParams): Promise<PastQuestionListResponse> {
    const { data } = await apiClient.get('/admin/past-questions', { params })
    return normalizeList(data)
  }

  async review(id: string, status: PastQuestionStatus, reviewNote?: string): Promise<PastQuestion> {
    const { data } = await apiClient.patch(`/admin/past-questions/${id}/review`, {
      status,
      reviewNote,
    })
    return normalize(data)
  }
}

export const pastQuestionsService = new PastQuestionsService()


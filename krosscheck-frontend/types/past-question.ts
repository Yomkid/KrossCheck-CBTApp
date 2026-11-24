export type PastQuestionStatus =
  | 'PENDING_REVIEW'
  | 'NEEDS_CORRECTION'
  | 'APPROVED'
  | 'REJECTED'
  | 'ARCHIVED'
export type PastQuestionSemester = 'FIRST' | 'SECOND' | 'THIRD' | 'OTHER'

export interface PastQuestion {
  id: string
  slug: string
  title: string
  description: string
  institution: string
  school?: string
  department?: string
  programme?: string
  level?: string
  semester?: PastQuestionSemester
  courseCode: string
  courseTitle: string
  academicSession?: string
  examinationYear: number
  examinationType?: string
  tags: string[]
  status: PastQuestionStatus
  filename?: string
  questionFileSize: string
  uploadedBy: string
  uploadedById: string
  downloadCount: number
  solutionRequestCount: number
  reviewNote?: string
  createdAt: string
  updatedAt: string
  publishedAt?: string
  year: number
  subject: string
  questionFile: string
  questionPages: number
  answers: Answer[]
  linkedExams: string[]
  linkedContents: string[]
  isPublished: boolean
  thumbnail?: string
}

export interface Answer {
  id: string
  pastQuestionId: string
  type: 'pdf' | 'doc' | 'image' | 'text'
  content: string
  fileSize?: string
  pages?: number
  isVerified: boolean
  uploadedBy: string
  createdAt: string
}

export interface PastQuestionSubmission {
  title: string
  description?: string
  institution: string
  school?: string
  department?: string
  programme?: string
  level?: string
  semester?: PastQuestionSemester
  courseCode: string
  courseTitle: string
  academicSession?: string
  examinationYear: number
  examinationType?: string
  tags: string[]
}

export interface PastQuestionFilters {
  institutions: string[]
  departments: string[]
  programmes: string[]
  levels: string[]
  courseCodes: string[]
  years: number[]
}

export interface PastQuestionListResponse {
  items: PastQuestion[]
  total: number
  page: number
  limit: number
  pages?: number
}

export interface PastQuestionContent {
  id: string
  title: string
  type: 'explanation' | 'solution' | 'notes' | 'summary'
  content: string
  pastQuestionId: string
  isPublished: boolean
  createdAt: string
}

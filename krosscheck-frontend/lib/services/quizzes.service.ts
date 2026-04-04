import apiClient from '@/lib/api/client'

export enum QuestionType {
  MULTIPLE_CHOICE = 'MULTIPLE_CHOICE',
  TRUE_FALSE      = 'TRUE_FALSE',
  SHORT_ANSWER    = 'SHORT_ANSWER',
  ESSAY           = 'ESSAY',
  MATCHING        = 'MATCHING',
  FILL_IN_BLANK   = 'FILL_IN_BLANK',
}

export enum QuizStatus {
  DRAFT     = 'DRAFT',
  PUBLISHED = 'PUBLISHED',
  ARCHIVED  = 'ARCHIVED',
}

export interface QuizQuestion {
  id: string
  question: string
  type: QuestionType
  options?: any[]
  correctAnswer?: any
  points: number
  explanation?: string
  order: number
  createdAt: string
}

export interface QuizAttempt {
  id: string
  quizId: string
  userId: string
  score?: number
  percentage?: number
  passed?: boolean
  startedAt: string
  submittedAt?: string
  timeSpent?: number
  answers: QuizAnswer[]
  user: { id: string; email: string; firstName?: string; lastName?: string }
}

export interface QuizAnswer {
  id: string
  questionId: string
  answer: any
  isCorrect?: boolean
  points?: number
  createdAt: string
  question: {
    id: string
    question: string
    type: QuestionType
    points: number
    explanation?: string
  }
}

export interface Quiz {
  id: string
  title: string
  description?: string
  lessonId?: string
  moduleId?: string
  passingScore: number
  timeLimit?: number
  maxAttempts?: number
  showAnswers: boolean
  shuffleQuestions: boolean
  status: QuizStatus
  questionCount: number
  totalPoints: number
  createdAt: string
  updatedAt: string
  questions?: QuizQuestion[]
  attempts?: QuizAttempt[]
  userAttempts?: number
  bestScore?: number
}

export interface QuizStatistics {
  quizId: string
  title: string
  totalAttempts: number
  uniqueAttempts: number
  averageScore: number
  averagePercentage: number
  passRate: number
  averageTimeSpent: number
  questionStatistics: {
    questionId: string
    question: string
    type: QuestionType
    correctAnswers: number
    totalAttempts: number
    accuracy: number
    averagePoints: number
  }[]
}

export interface CreateQuizDto {
  title: string
  description?: string
  lessonId?: string
  moduleId?: string
  passingScore?: number
  timeLimit?: number
  maxAttempts?: number
  showAnswers?: boolean
  shuffleQuestions?: boolean
  shuffleOptions?: boolean
  status?: QuizStatus
  questions?: {
    question: string
    type: QuestionType
    options?: any[]
    correctAnswer: any
    points?: number
    explanation?: string
    metadata?: Record<string, any>
  }[]
  tags?: string[]
}

export interface UpdateQuizDto {
  title?: string
  description?: string
  passingScore?: number
  timeLimit?: number
  maxAttempts?: number
  showAnswers?: boolean
  shuffleQuestions?: boolean
  status?: QuizStatus
}

export interface QuizFilterDto {
  lessonId?: string
  moduleId?: string
  courseId?: string
  status?: string
  published?: boolean
  search?: string
}

export interface AddQuestionDto {
  question: string
  type: QuestionType
  options?: any[]
  correctAnswer: any
  points?: number
  explanation?: string
  metadata?: Record<string, any>
}

export const quizzesService = {
  // List quizzes
  async list(orgId: string, filter: QuizFilterDto = {}): Promise<Quiz[]> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes`, { params: filter })
    return res.data
  },

  // Get one quiz
  async getOne(quizId: string, orgId: string): Promise<Quiz> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/${quizId}`)
    return res.data
  },

  // Create quiz
  async create(orgId: string, dto: CreateQuizDto): Promise<Quiz> {
    const res = await apiClient.post(`/orgs/${orgId}/quizzes`, dto)
    return res.data
  },

  // Update quiz
  async update(quizId: string, orgId: string, dto: UpdateQuizDto): Promise<Quiz> {
    const res = await apiClient.put(`/orgs/${orgId}/quizzes/${quizId}`, dto)
    return res.data
  },

  // Delete quiz
  async remove(quizId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/quizzes/${quizId}`)
  },

  // Get quiz questions
  async getQuestions(quizId: string, orgId: string): Promise<QuizQuestion[]> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/${quizId}/questions`)
    return res.data
  },

  // Add question
  async addQuestion(quizId: string, orgId: string, dto: AddQuestionDto): Promise<QuizQuestion> {
    const res = await apiClient.post(`/orgs/${orgId}/quizzes/${quizId}/questions`, dto)
    return res.data
  },

  // Update question
  async updateQuestion(questionId: string, orgId: string, dto: Partial<AddQuestionDto>): Promise<QuizQuestion> {
    const res = await apiClient.put(`/orgs/${orgId}/quizzes/questions/${questionId}`, dto)
    return res.data
  },

  // Delete question
  async deleteQuestion(questionId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/quizzes/questions/${questionId}`)
  },

  // Reorder question
  async reorderQuestion(questionId: string, orgId: string, order: number): Promise<void> {
    await apiClient.put(`/orgs/${orgId}/quizzes/questions/${questionId}/order`, { order })
  },

  // Start quiz attempt (student)
  async start(quizId: string, orgId: string): Promise<QuizAttempt> {
    const res = await apiClient.post(`/orgs/${orgId}/quizzes/${quizId}/start`)
    return res.data
  },

  // Submit quiz answers (student)
  async submit(quizId: string, orgId: string, answers: Record<string, any>): Promise<QuizAttempt> {
    const res = await apiClient.post(`/orgs/${orgId}/quizzes/${quizId}/submit`, { answers })
    return res.data
  },

  // Get all attempts for a quiz (instructor)
  async getAttempts(quizId: string, orgId: string): Promise<QuizAttempt[]> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/${quizId}/attempts`)
    return res.data
  },

  // Get one attempt
  async getAttempt(attemptId: string, orgId: string): Promise<QuizAttempt> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/attempts/${attemptId}`)
    return res.data
  },

  // Get my attempts
  async getMyAttempts(orgId: string): Promise<QuizAttempt[]> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/my/attempts`)
    return res.data
  },

  // Get statistics
  async getStatistics(quizId: string, orgId: string): Promise<QuizStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/${quizId}/statistics`)
    return res.data
  },

  // Get quizzes for a module
  async getModuleQuizzes(moduleId: string, orgId: string): Promise<Quiz[]> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/module/${moduleId}`)
    return res.data
  },

  // Get quiz for a lesson
  async getLessonQuiz(lessonId: string, orgId: string): Promise<Quiz> {
    const res = await apiClient.get(`/orgs/${orgId}/quizzes/lesson/${lessonId}`)
    return res.data
  },
}
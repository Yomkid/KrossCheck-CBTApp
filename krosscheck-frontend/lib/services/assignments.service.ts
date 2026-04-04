import apiClient from '@/lib/api/client'

export interface Assignment {
  id: string
  title: string
  description?: string
  moduleId: string
  fileUrl?: string
  dueDate?: string
  totalMarks?: number
  createdAt: string
  updatedAt: string
  submissionCount?: number
  gradedCount?: number
}

export interface AssignmentSubmission {
  id: string
  assignmentId: string
  userId: string
  fileUrl?: string
  grade?: number
  feedback?: string
  submittedAt: string
  createdAt: string
  user?: {
    id: string
    email: string
    firstName?: string
    lastName?: string
  }
}

export interface AssignmentStatistics {
  totalSubmissions: number
  gradedSubmissions: number
  averageGrade: number
  highestGrade: number
  lowestGrade: number
  submissionRate: number
}

export interface StudentPerformance {
  assignmentId: string
  assignmentTitle: string
  moduleTitle: string
  courseTitle: string
  grade?: number
  totalMarks?: number
  percentage?: number
  submittedAt: string
  feedback?: string
}

export interface CreateAssignmentDto {
  title: string
  moduleId: string
  description?: string
  fileUrl?: string
  dueDate?: string
  totalMarks?: number
}

export interface UpdateAssignmentDto extends Partial<CreateAssignmentDto> {}

export interface SubmitAssignmentDto {
  fileUrl?: string
  fileUrls?: string[]
}

export interface GradeAssignmentDto {
  score: number
  feedback?: string
}

export interface AssignmentFilterDto {
  moduleId?: string
  dueBefore?: string
  dueAfter?: string
}

export const assignmentsService = {
  // List assignments
  async list(orgId: string, filter: AssignmentFilterDto = {}): Promise<Assignment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments`, { params: filter })
    return res.data
  },

  // Get one assignment
  async getOne(assignmentId: string, orgId: string): Promise<Assignment> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/${assignmentId}`)
    return res.data
  },

  // Create assignment
  async create(orgId: string, dto: CreateAssignmentDto): Promise<Assignment> {
    const res = await apiClient.post(`/orgs/${orgId}/assignments`, dto)
    return res.data
  },

  // Update assignment
  async update(assignmentId: string, orgId: string, dto: UpdateAssignmentDto): Promise<Assignment> {
    const res = await apiClient.put(`/orgs/${orgId}/assignments/${assignmentId}`, dto)
    return res.data
  },

  // Delete assignment
  async remove(assignmentId: string, orgId: string): Promise<void> {
    await apiClient.delete(`/orgs/${orgId}/assignments/${assignmentId}`)
  },

  // Submit assignment (student)
  async submit(assignmentId: string, orgId: string, dto: SubmitAssignmentDto): Promise<AssignmentSubmission> {
    const res = await apiClient.post(`/orgs/${orgId}/assignments/${assignmentId}/submit`, dto)
    return res.data
  },

  // Get all submissions for an assignment (instructor)
  async getSubmissions(assignmentId: string, orgId: string): Promise<AssignmentSubmission[]> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/${assignmentId}/submissions`)
    return res.data
  },

  // Get a single submission
  async getSubmission(submissionId: string, orgId: string): Promise<AssignmentSubmission> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/submissions/${submissionId}`)
    return res.data
  },

  // Grade a submission
  async grade(submissionId: string, orgId: string, dto: GradeAssignmentDto): Promise<AssignmentSubmission> {
    const res = await apiClient.put(`/orgs/${orgId}/assignments/submissions/${submissionId}/grade`, dto)
    return res.data
  },

  // Get assignments for a module
  async getModuleAssignments(moduleId: string, orgId: string): Promise<Assignment[]> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/module/${moduleId}`)
    return res.data
  },

  // Get my submissions (student)
  async getMySubmissions(orgId: string, courseId?: string): Promise<AssignmentSubmission[]> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/student/submissions`, {
      params: { courseId },
    })
    return res.data
  },

  // Get assignment statistics (instructor)
  async getStatistics(assignmentId: string, orgId: string): Promise<AssignmentStatistics> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/${assignmentId}/statistics`)
    return res.data
  },

  // Get student performance
  async getStudentPerformance(orgId: string, courseId?: string): Promise<StudentPerformance[]> {
    const res = await apiClient.get(`/orgs/${orgId}/assignments/student/performance`, {
      params: { courseId },
    })
    return res.data
  },
}
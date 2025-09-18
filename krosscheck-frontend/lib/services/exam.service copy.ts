// lib/services/exam.service.ts
import apiClient from '@/lib/api/client'

export const examService = {
  // Get all exams for an organization
  getExams: (orgId: string) => 
    apiClient.get(`/orgs/${orgId}/exams`, { withCredentials: true }),

  // Get single exam
  getExam: (orgId: string, examId: string) => 
    apiClient.get(`/orgs/${orgId}/exams/${examId}`, { withCredentials: true }),

  // Create exam
  createExam: (orgId: string, data: any) => 
    apiClient.post(`/orgs/${orgId}/exams`, data, { withCredentials: true }),

  // Update exam
  updateExam: (orgId: string, examId: string, data: any) => 
    apiClient.patch(`/orgs/${orgId}/exams/${examId}`, data, { withCredentials: true }),

  // Delete exam
  deleteExam: (orgId: string, examId: string) => 
    apiClient.delete(`/orgs/${orgId}/exams/${examId}`, { withCredentials: true }),

  // Get exam questions
  getExamQuestions: (orgId: string, examId: string) => 
    apiClient.get(`/orgs/${orgId}/exams/${examId}/questions`, { withCredentials: true }),

  // Add question to exam
  addQuestionToExam: (orgId: string, examId: string, data: any) => 
    apiClient.post(`/orgs/${orgId}/exams/${examId}/questions`, data, { withCredentials: true }),
}
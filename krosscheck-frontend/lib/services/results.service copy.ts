// lib/services/results.service.ts
import apiClient from '@/lib/api/client';

export interface ExamResult {
  id: string;
  attemptId: string;
  examId: string;
  score: number;
  percentage: number;
  passed: boolean;
  createdAt: string;
  updatedAt: string;
  attempt?: {
    id: string;
    userId: string;
    examId: string;
    status: string;
    startedAt: string;
    completedAt: string;
    user?: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
    };
    exam?: {
      id: string;
      title: string;
      passingScore: number;
    };
  };
}

export interface ResultsSummary {
  total: number;
  passed: number;
  failed: number;
  averageScore: number;
  passRate: number;
}

export const resultsService = {
  // Get results for a specific exam
  getExamResults(orgId: string, examId: string): Promise<ExamResult[]> {
    return apiClient
      .get(`/orgs/${orgId}/exams/${examId}/results`)
      .then((res) => res.data);
  },

  // Get a specific result
  getResult(orgId: string, examId: string, resultId: string): Promise<ExamResult> {
    return apiClient
      .get(`/orgs/${orgId}/exams/${examId}/results/${resultId}`)
      .then((res) => res.data);
  },

  // Get results summary/analytics
  getResultsSummary(orgId: string, examId: string): Promise<ResultsSummary> {
    return apiClient
      .get(`/orgs/${orgId}/exams/${examId}/results/summary`)
      .then((res) => res.data);
  },

  // Export results
  exportResults(orgId: string, examId: string, format: 'csv' | 'pdf' = 'csv'): Promise<Blob> {
    return apiClient
      .get(`/orgs/${orgId}/exams/${examId}/results/export`, {
        params: { format },
        responseType: 'blob'
      })
      .then((res) => res.data);
  },

  // Complete an attempt (if needed from frontend)
  completeAttempt(orgId: string, examId: string, attemptId: string): Promise<ExamResult> {
    return apiClient
      .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/complete`)
      .then((res) => res.data);
  }
};
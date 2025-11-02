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
  // ✅ UPDATED: orgId is now optional
  getExamResults(examId: string, orgId?: string): Promise<ExamResult[]> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results`)
        .then((res) => res.data);
    } else {
      return apiClient
        .get(`/exams/${examId}/results`)
        .then((res) => res.data);
    }
  },

  // ✅ UPDATED: orgId is now optional
  getResult(examId: string, resultId: string, orgId?: string): Promise<ExamResult> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/${resultId}`)
        .then((res) => res.data);
    } else {
      return apiClient
        .get(`/exams/${examId}/results/${resultId}`)
        .then((res) => res.data);
    }
  },

  // ✅ UPDATED: orgId is now optional
  getResultsSummary(examId: string, orgId?: string): Promise<ResultsSummary> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/summary`)
        .then((res) => res.data);
    } else {
      // For public exams, calculate summary from results
      return this.getExamResults(examId, orgId).then(results => {
        const total = results.length;
        const passed = results.filter(r => r.passed).length;
        const failed = total - passed;
        const averageScore = results.reduce((sum, r) => sum + r.percentage, 0) / total;
        const passRate = (passed / total) * 100;

        return { total, passed, failed, averageScore, passRate };
      });
    }
  },

  // ✅ UPDATED: orgId is now optional
  exportResults(examId: string, format: 'csv' | 'pdf' = 'csv', orgId?: string): Promise<Blob> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/export`, {
          params: { format },
          responseType: 'blob'
        })
        .then((res) => res.data);
    } else {
      // For public exams, you might want to implement this later
      throw new Error('Public results export not implemented');
    }
  },

  // ✅ UPDATED: orgId is now optional - THIS IS THE KEY FIX
  completeAttempt(examId: string, attemptId: string, orgId?: string): Promise<ExamResult> {
    if (orgId) {
      return apiClient
        .post(`/orgs/${orgId}/exams/${examId}/attempts/${attemptId}/complete`)
        .then((res) => res.data);
    } else {
      return apiClient
        .post(`/exams/${examId}/attempts/${attemptId}/complete`)
        .then((res) => res.data);
    }
  }
};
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

export interface OrgExamBreakdown {
  examId: string;
  examTitle: string;
  averageScore: number;
  passRate: number;
  totalAttempts: number;
}

export interface OrgTopPerformer {
  userId: string;
  fullName: string;
  averageScore: number;
  totalAttempts: number;
}

export interface OrgResultsSummary {
  totalExams: number;
  totalAttempts: number;
  averageScore: number;
  passRate: number;
  examBreakdown: OrgExamBreakdown[];
  topPerformers: OrgTopPerformer[];
}

export const resultsService = {
  // ✅ Get results for a specific exam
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

  // ✅ Get single result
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

  // ✅ Get exam summary
  getResultsSummary(examId: string, orgId?: string): Promise<ResultsSummary> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/summary`)
        .then((res) => res.data);
    } else {
      return this.getExamResults(examId, orgId).then((results) => {
        const total = results.length;
        const passed = results.filter((r) => r.passed).length;
        const failed = total - passed;
        const averageScore = total
          ? results.reduce((sum, r) => sum + r.percentage, 0) / total
          : 0;
        const passRate = total ? (passed / total) * 100 : 0;
        return { total, passed, failed, averageScore, passRate };
      });
    }
  },

  // ✅ Export results (future-proof)
  exportResults(examId: string, format: 'csv' | 'pdf' = 'csv', orgId?: string): Promise<Blob> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/export`, {
          params: { format },
          responseType: 'blob',
        })
        .then((res) => res.data);
    } else {
      throw new Error('Public results export not implemented');
    }
  },

  // ✅ Complete exam attempt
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
  },

  // NEW: User Results

  // ✅ NEW: Org-wide results analytics
  getOrgResultsSummary(orgId: string): Promise<OrgResultsSummary> {
    return apiClient
      .get(`/orgs/${orgId}/results/summary`)
      .then((res) => res.data);
  },
};

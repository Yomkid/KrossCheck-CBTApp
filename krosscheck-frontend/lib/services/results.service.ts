// lib/services/results.service.ts
import apiClient from '@/lib/api/client';

export interface ExamResult {
  id: string;
  attemptId: string;
  examId: string;
  userId: string;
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
      totalQuestions?: number;
      duration?: number;
    };
  };
}

export interface UserResult {
  createdAt: string;
  id: string;
  examId: string;
  examTitle: string;
  score: number;
  percentage: number;
  passed: boolean;
  completedAt: string;
  attemptId: string;
  passingScore: number;
  totalQuestions?: number;
  timeSpent?: number; // in minutes
  rank?: number; // user's rank in this exam
}

export interface UserResultsSummary {
  totalExamsTaken: number;
  totalPassed: number;
  totalFailed: number;
  averageScore: number;
  overallPassRate: number;
  totalTimeSpent: number; // in minutes
  recentResults: UserResult[];
  strengths: string[]; // topics/subjects user is strong in
  weaknesses: string[]; // topics/subjects user needs improvement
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
  totalParticipants: number;
}

export interface OrgTopPerformer {
  userId: string;
  fullName: string;
  email: string;
  averageScore: number;
  totalAttempts: number;
  totalPassed: number;
}

export interface OrgResultsSummary {
  totalExams: number;
  totalAttempts: number;
  totalParticipants: number;
  averageScore: number;
  passRate: number;
  examBreakdown: OrgExamBreakdown[];
  topPerformers: OrgTopPerformer[];
  recentActivity: {
    examTitle: string;
    userName: string;
    score: number;
    passed: boolean;
    completedAt: string;
  }[];
}

export interface UserExamStats {
  examId: string;
  examTitle: string;
  bestScore: number;
  attempts: number;
  lastAttempt: string;
  averageScore: number;
  improvement: number; // percentage improvement from first to last attempt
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

  // ✅ NEW: Get user's own results
  getMyResults(): Promise<UserResult[]> {
    return apiClient
      .get('/me/results')
      .then((res) => res.data);
  },

  // ✅ NEW: Get user's results summary and analytics
  getMyResultsSummary(): Promise<UserResultsSummary> {
    return apiClient
      .get('/me/results/summary')
      .then((res) => res.data);
  },

  // ✅ NEW: Get user's exam-specific statistics
  getMyExamStats(examId: string): Promise<UserExamStats> {
    return apiClient
      .get(`/me/results/exams/${examId}/stats`)
      .then((res) => res.data);
  },

  // ✅ NEW: Get user's recent activity
  getMyRecentResults(limit: number = 5): Promise<UserResult[]> {
    return apiClient
      .get('/me/results/recent', { params: { limit } })
      .then((res) => res.data);
  },

  // ✅ NEW: Compare user's performance with others
  getMyPerformanceComparison(examId?: string): Promise<{
    userScore: number;
    averageScore: number;
    rank: number;
    totalParticipants: number;
    percentile: number;
  }> {
    const url = examId 
      ? `/me/results/compare?examId=${examId}`
      : '/me/results/compare';
    
    return apiClient
      .get(url)
      .then((res) => res.data);
  },

  // ✅ NEW: Get user's progress over time
  getMyProgressTimeline(days: number = 30): Promise<{
    date: string;
    examsTaken: number;
    averageScore: number;
    passed: number;
  }[]> {
    return apiClient
      .get('/me/results/progress', { params: { days } })
      .then((res) => res.data);
  },

  // ✅ NEW: Org-wide results analytics
  getOrgResultsSummary(orgId: string): Promise<OrgResultsSummary> {
    return apiClient
      .get(`/orgs/${orgId}/results/summary`)
      .then((res) => res.data);
  },

  // ✅ NEW: Get org exam results with filters
  getOrgExamResults(
    orgId: string, 
    examId: string, 
    filters?: {
      dateFrom?: string;
      dateTo?: string;
      passedOnly?: boolean;
      sortBy?: 'score' | 'date' | 'name';
      sortOrder?: 'asc' | 'desc';
    }
  ): Promise<ExamResult[]> {
    return apiClient
      .get(`/orgs/${orgId}/exams/${examId}/results`, { params: filters })
      .then((res) => res.data);
  },

  // ✅ NEW: Get user's results within an org context
  getOrgUserResults(orgId: string, userId: string): Promise<UserResult[]> {
    return apiClient
      .get(`/orgs/${orgId}/users/${userId}/results`)
      .then((res) => res.data);
  },

  // ✅ NEW: Download certificate for a result
  downloadCertificate(resultId: string, examId: string, orgId?: string): Promise<Blob> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/${resultId}/certificate`, {
          responseType: 'blob',
        })
        .then((res) => res.data);
    } else {
      return apiClient
        .get(`/exams/${examId}/results/${resultId}/certificate`, {
          responseType: 'blob',
        })
        .then((res) => res.data);
    }
  },

  // ✅ NEW: Get detailed result analysis
  getResultAnalysis(resultId: string, examId: string, orgId?: string): Promise<{
    result: ExamResult;
    topicBreakdown: {
      topic: string;
      correct: number;
      total: number;
      percentage: number;
    }[];
    timeAnalysis: {
      averageTimePerQuestion: number;
      totalTimeSpent: number;
    };
    comparison: {
      userScore: number;
      averageScore: number;
      rank: number;
    };
  }> {
    if (orgId) {
      return apiClient
        .get(`/orgs/${orgId}/exams/${examId}/results/${resultId}/analysis`)
        .then((res) => res.data);
    } else {
      return apiClient
        .get(`/exams/${examId}/results/${resultId}/analysis`)
        .then((res) => res.data);
    }
  }
};
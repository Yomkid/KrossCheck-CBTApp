// src/analytics/dto/user-analytics.dto.ts
export class RecentAttemptDto {
  examId: string;
  examTitle: string;
  score: number;
  percentage: number;
  passed: boolean;
  completedAt: Date;
}

export class ExamPerformanceDto {
  examId: string;
  examTitle: string;
  attempts: number;
  passed: number;
  bestScore: number;
}

export class UserAnalyticsDto {
  userId: string;
  totalExamsTaken: number;
  totalExamsPassed: number;
  passRate: number;
  recentAttempts: RecentAttemptDto[];
  examPerformance: ExamPerformanceDto[];
}
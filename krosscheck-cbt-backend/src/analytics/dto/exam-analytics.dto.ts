// src/analytics/dto/exam-analytics.dto.ts
export class QuestionStatDto {
  questionId: string;
  questionText: string;
  totalAttempts: number;
  correctAttempts: number;
  correctPercentage: number;
}

export class ExamAnalyticsDto {
  examId: string;
  examTitle: string;
  totalAttempts: number;
  averageScore: number;
  passRate: number;
  questionAnalytics: QuestionStatDto[];
}
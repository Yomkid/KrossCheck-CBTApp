// src/modules/results/dto/result-summary.dto.ts
export class ResultSummaryDto {
  totalAttempts: number;
  averageScore: number;
  passedCount: number;
  passRate: number;
  exams: {
    examId: string;
    examTitle: string;
    score: number;
    passed: boolean;
    date: Date;
  }[];
}

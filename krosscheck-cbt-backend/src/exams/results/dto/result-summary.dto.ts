// src/modules/results/dto/result-summary.dto.ts
export class ResultSummaryDto {
  totalExams: number;
  passedExams: number;
  failedExams: number;
  // ─── Legacy aliases (kept for backwards compat) ───────────────────────
  /** @deprecated use totalExams */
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

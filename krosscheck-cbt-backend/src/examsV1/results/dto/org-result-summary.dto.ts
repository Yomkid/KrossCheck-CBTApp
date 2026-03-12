// src/modules/results/dto/org-result-summary.dto.ts
export class OrgExamBreakdown {
  examId: string;
  examTitle: string;
  averageScore: number;
  passRate: number;
  totalAttempts: number;
}

export class OrgTopPerformer {
  userId: string;
  fullName: string;
  averageScore: number;
  totalAttempts: number;
}

export class OrgResultSummaryDto {
  totalExams: number;
  totalAttempts: number;
  averageScore: number;
  passRate: number;
  examBreakdown: OrgExamBreakdown[];
  topPerformers: OrgTopPerformer[];
}

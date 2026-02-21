// src/analytics/dto/sector-analytics.dto.ts
export class ExamStatDto {
  examId: string;
  examTitle: string;
  attempts: number;
  passed: number;
  passRate: number;
}

export class SectorAnalyticsDto {
  sectorId: string;
  sectorName: string;
  totalExams: number;
  totalAttempts: number;
  totalPassed: number;
  averageScore: number;
  passRate: number;
  examStats: ExamStatDto[];
  lastUpdated: Date;
}
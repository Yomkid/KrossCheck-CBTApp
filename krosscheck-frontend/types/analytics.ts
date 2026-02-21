// types/analytics.ts

// Exam Stat Types
export interface ExamStat {
  examId: string;
  examTitle: string;
  attempts: number;
  passed: number;
  passRate: number;
}

// Sector Analytics
export interface SectorAnalytics {
  sectorId: string;
  sectorName: string;
  totalExams: number;
  totalAttempts: number;
  totalPassed: number;
  averageScore: number;
  passRate: number;
  examStats: ExamStat[];
  lastUpdated: Date;
}

// Question Statistics
export interface QuestionStat {
  questionId: string;
  questionText: string;
  totalAttempts: number;
  correctAttempts: number;
  correctPercentage: number;
}

// Exam Analytics
export interface ExamAnalytics {
  examId: string;
  examTitle: string;
  totalAttempts: number;
  averageScore: number;
  passRate: number;
  questionAnalytics: QuestionStat[];
}

// Recent Attempt
export interface RecentAttempt {
  examId: string;
  examTitle: string;
  score: number;
  percentage: number;
  passed: boolean;
  completedAt: Date;
}

// Exam Performance
export interface ExamPerformance {
  examId: string;
  examTitle: string;
  attempts: number;
  passed: number;
  bestScore: number;
}

// User Analytics
export interface UserAnalytics {
  userId: string;
  totalExamsTaken: number;
  totalExamsPassed: number;
  passRate: number;
  recentAttempts: RecentAttempt[];
  examPerformance: ExamPerformance[];
}

// Dashboard Summary
export interface DashboardAnalytics {
  sectorStats?: SectorAnalytics;
  recentActivity: any[];
  topPerformingExams: ExamStat[];
}

// API Response Wrapper
export interface ApiResponse<T> {
  data: T;
  message?: string;
  statusCode: number;
}

// Union type for all analytics responses
export type AnalyticsData = 
  | SectorAnalytics 
  | ExamAnalytics 
  | UserAnalytics;
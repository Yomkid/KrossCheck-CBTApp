import { ReactNode } from "react";

// types/sector-exam.ts
export interface CreateSectorExamDto {
  sectorId: string;
  examId: string;
}

export interface SectorExam {
  id: string;
  sectorId: string;
  examId: string;
  attemptId: string;
  createdAt: string;
  updatedAt: string;
  exam?: Exam;
}

// Reuse your existing Exam type or create a basic one
// export interface Exam {
//   id: string;
//   title: string;
//   description?: string;
//   duration: number;
//   totalQuestions: number;
//   isPublic: boolean;
//   isPremium: boolean;
//   organizationId: string;
//   createdAt: string;
//   updatedAt: string;
// }


export interface Exam {
  isPublic: any;
  totalQuestions: ReactNode;
  questionCount: number
  id: string
  orgId: string
  title: string
  description: string
  duration: number
  passingScore: number
  maxAttempts: number
  status: string
  publishedAt: string | null
  createdAt: string
  updatedAt: string
}

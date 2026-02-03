// types/sector-exam.ts
export interface CreateSectorExamDto {
  sectorId: string;
  examId: string;
}

export interface SectorExam {
  id: string;
  sectorId: string;
  examId: string;
  createdAt: string;
  updatedAt: string;
  exam?: Exam;
  code?: string;
}

export interface Exam {
  id: string;
  title: string;
  description?: string;
  duration: number;
  totalQuestions: number;
  isPublic: any;
  isPremium: boolean;
  orgId: string;
  questionCount: number
  passingScore: number
  maxAttempts: number
  status: string
  publishedAt: string | null
  createdAt: string
  updatedAt: string
  code?: string;
}

  

// types/activity.ts
export interface Activity {
  id: string;
  type: 'exam_added' | 'exam_removed' | 'subscription' | 'user_joined';
  description: string;
  user: {
    name: string;
    email: string;
  };
  createdAt: string;
  metadata?: Record<string, any>;
}

// types/analytics.ts
export interface AnalyticsData {
  totalSubscribers: number;
  totalExams: number;
  totalAttempts: number;
  averageScore: number;
  completionRate: number;
  recentGrowth: number;
  performanceData: {
    examTitle: string;
    averageScore: number;
    completionRate: number;
  }[];
  growthData: {
    date: string;
    subscribers: number;
  }[];
}


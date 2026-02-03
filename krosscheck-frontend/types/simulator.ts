// types/simulator.ts

export interface SimulatorSession {
  id: string;
  userId: string;
  sectorId: string;
  totalQuestions: number;
  duration: number | null;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'PAUSED' | 'CANCELLED' | 'EXPIRED';
  startedAt: string;
  completedAt: string | null;
  createdAt: string;
  violations: number;
  pausedAt: string | null;
  resumedAt: string | null;
  totalPausedTime: number;
  examAttemptId: string | null;
  metadata: SimulatorMetadata;
  sector: {
    id: string;
    name: string;
  };
}

export interface SimulatorMetadata {
  examIds: string[];
  distribution?: Record<string, number>;
  difficultyMode: string;
  difficultyConfig: {
    easy: number;
    medium: number;
    hard: number;
  };
  difficultyBreakdown: DifficultyBreakdown;
  scoringMethod: string;
  totalPossiblePoints: number;
  subscriptionId?: string;
  subscriptionType?: string;
  practiceMode: boolean;
  allowReview: boolean;
  createdAt: string;
  instructions?: string[];
}

export interface DifficultyBreakdown {
  EASY: DifficultyStats;
  MEDIUM: DifficultyStats;
  HARD: DifficultyStats;
  UNKNOWN?: DifficultyStats;
}

export interface DifficultyStats {
  count: number;
  points: number;
  pointsEarned?: number;
  pointsPossible?: number;
  correct?: number;
  total?: number;
  percentage?: number;
  percentageByCount: number;
  percentageByPoints?: number;
  accuracyRate?: number;
}

export interface SimulatorQuestion {
  id: string;
  order: number;
  points: number;
  text: string;
  type: string;
  options: any;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  sourceExam: {
    id: string;
    title: string;
  };
  media?: any;
  isFlagged: boolean;
  isAnswered: boolean;
}

export interface SimulatorQuestionsResponse {
  questions: SimulatorQuestion[];
  totalQuestions: number;
  totalPoints: number;
  timeRemaining: number | null;
  totalPausedTime: number;
  isPaused: boolean;
  flaggedCount: number;
}

export interface StartSimulatorDto {
  sectorId: string;
  examIds: string[];
  totalQuestions: number;
  duration?: number;
  distribution?: Record<string, number>;
  difficultyMode?: 'BALANCED' | 'REALISTIC' | 'CUSTOM' | 'ALL_DIFFICULTIES' | 'CHALLENGING' | 'EASY_PRACTICE';
  difficultyDistribution?: {
    easy?: number;
    medium?: number;
    hard?: number;
  };
  timed?: boolean;
  allowReview?: boolean;
  practiceMode?: boolean;
}

export interface StartSimulatorResponse {
  simulatorId: string;
  attemptId: string;
  totalQuestions: number;
  totalPossiblePoints: number;
  duration: number;
  difficultyBreakdown: DifficultyBreakdown;
  difficultyMode: string;
  practiceMode: boolean;
  scoringMethod: string;
  expiresAt: string;
  isPremium: boolean;
  instructions: string[];
  note: string;
}

export interface SubmitAnswerResponse {
  success: boolean;
  answerId: string;
  isCorrect: boolean;
  feedback?: {
    correctAnswer: string[];
    explanation: string;
    difficulty: string;
    tags: string[];
  };
}

export interface SimulatorResult {
  success: boolean;
  score: number;
  passed: boolean;
  totalPointsEarned: number;
  totalPossiblePoints: number;
  correctAnswers: number;
  totalQuestions: number;
  subjectBreakdown: Record<string, SubjectStats>;
  difficultyBreakdown: DifficultyBreakdown;
  timeAnalysis: {
    totalTime: number;
    totalElapsed: number;
    pausedTime: number;
    averagePerQuestion: number;
  };
  recommendations: string[];
  certificateEligible: boolean;
  canRetry: boolean;
}

export interface SubjectStats {
  correct: number;
  total: number;
  pointsEarned: number;
  pointsPossible: number;
  percentage: number;
  accuracyRate: number;
}

export interface SimulatorReview {
  simulatorId: string;
  status: string;
  completedAt: string;
  score: number;
  percentage: number;
  passed: boolean;
  totalQuestions: number;
  correctAnswers: number;
  incorrectAnswers: number;
  duration: number;
  timeSpent: number;
  averageTimePerQuestion: number;
  subjectBreakdown: Record<string, SubjectStats>;
  difficultyBreakdown: DifficultyBreakdown;
  questions: ReviewQuestion[];
  summary: {
    correct: number;
    incorrect: number;
    flagged: number;
    unanswered: number;
  };
  correctQuestionIds: string[];
  incorrectQuestionIds: string[];
  flaggedQuestionIds: string[];
  recommendations: string[];
}

export interface ReviewQuestion {
  questionId: string;
  order: number;
  text: string;
  type: string;
  // options: any;
  difficulty: string;
  points: number;
  sourceExam: {
    id: string;
    title: string;
  };
  options?: Array<{
    text: string;
    imageUrl?: string;  // ✅ Added
  }>;
  imageUrl?: string;     // ✅ Added
  exam?: {               // ✅ Added
    title: string;
    id: string;
  }; userAnswer: string[] | null;
  correctAnswer: string[];
  isCorrect: boolean;
  explanation: string;
  isFlagged: boolean;
  tags: string[];
}
// export interface ReviewQuestion {
//   questionId: string;
//   order: number;
//   text: string;
//   type: string;
//   options: any;
//   difficulty: string;
//   points: number;
//   sourceExam: {
//     id: string;
//     title: string;
//   };
//   media?: any;
//   userAnswer: string[] | null;
//   correctAnswer: string[];
//   isCorrect: boolean;
//   explanation: string;
//   isFlagged: boolean;
//   tags: string[];
// }

export interface PauseStatus {
  simulatorId: string;
  status: string;
  isPaused: boolean;
  pausedAt: string | null;
  resumedAt: string | null;
  currentPauseDuration: number;
  totalPausedTime: number;
  timeRemaining: number | null;
  canPause: boolean;
  canResume: boolean;
}

export interface SimulatorAvailability {
  canStart: boolean;
  isPremium: boolean;
  hasSubscription: boolean;
  activeSessionsCount: number;
  maxActiveSessions: number;
  availableExams: number;
  reason: string | null;
}

export interface SectorExam {
  code: any;
  id: string;
  title: string;
  description: string;
  totalQuestions: number;
  difficultyBreakdown: {
    EASY: number;
    MEDIUM: number;
    HARD: number;
    UNKNOWN: number;
  };
}

export interface Sector {
  id: string;
  name: string;
  code: string;
  description: string;
  isActive: boolean;
  isPremium: boolean;
  type: string;
}
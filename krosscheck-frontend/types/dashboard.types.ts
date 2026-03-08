export interface UserStats {
  totalExams: number;
  averageScore: number;
  bestScore: number;
  currentStreak: number;
  coursesChecked: number;
  totalPracticeHours: number;
}

export interface ContinueLearningItem {
  id: string;
  title: string;
  type: 'EXAM' | 'VIDEO' | 'PRACTICE' | 'CROSSCHECK';
  progress: number;
  lastAccessed: string;
  route: string;
}

export interface RecommendedExam {
  id: string;
  title: string;
  subject: string;
  difficulty: 'Easy' | 'Medium' | 'Hard';
  attempts: number;
  route: string;
}

export interface WalletActivity {
  id: string;
  description: string;
  amount: number;
  type: 'CREDIT' | 'DEBIT';
  date: string;
}

export interface UserProgress {
  level: number;
  levelName: string;
  xp: number;
  xpToNextLevel: number;
  badges: string[];
}

export interface TrendingItem {
  id: string;
  title: string;
  category: 'EXAM' | 'COURSE' | 'VIDEO';
  usersCount: number;
  route: string;
}

export interface Announcement {
  id: string;
  title: string;
  description: string;
  type: 'INFO' | 'WARNING' | 'PROMO';
}

export interface ResourceOverview {
  totalPastQuestions: number;
  totalVideos: number;
  totalNotes: number;
  totalProjects: number;
}

export interface LeaderboardItem {
  id: string;
  name: string;
  score: number;
}

export interface DashboardData {
  stats: UserStats;
  continueLearning: ContinueLearningItem[];
  recommendedExams: RecommendedExam[];
  walletActivity: WalletActivity[];
  progress: UserProgress;
  trending: TrendingItem[];
  announcements: Announcement[];
  resources: ResourceOverview;
  leaderboard: LeaderboardItem[];
}
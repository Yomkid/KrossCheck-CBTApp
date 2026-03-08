import { DashboardData } from './dashboard.types';

export const dummyDashboardData: DashboardData = {
  stats: {
    totalExams: 18,
    averageScore: 74,
    bestScore: 96,
    currentStreak: 5,
    coursesChecked: 3,
    totalPracticeHours: 12,
  },

  continueLearning: [
    {
      id: '1',
      title: 'JAMB CBT Simulation - Physics',
      type: 'EXAM',
      progress: 65,
      lastAccessed: '2 hours ago',
      route: '/dashboard/simulator/physics',
    },
    {
      id: '2',
      title: 'WAEC Mathematics Practice',
      type: 'PRACTICE',
      progress: 40,
      lastAccessed: 'Yesterday',
      route: '/dashboard/practice/mathematics',
    },
  ],

  recommendedExams: [
    {
      id: '1',
      title: 'JAMB Mock 2026',
      subject: 'General',
      difficulty: 'Medium',
      attempts: 2450,
      route: '/dashboard/exams/jamb-mock',
    },
    {
      id: '2',
      title: 'WAEC Physics Challenge',
      subject: 'Physics',
      difficulty: 'Hard',
      attempts: 1800,
      route: '/dashboard/exams/waec-physics',
    },
  ],

  walletActivity: [
    {
      id: '1',
      description: 'JAMB Pin Purchase',
      amount: -3500,
      type: 'DEBIT',
      date: 'Today',
    },
    {
      id: '2',
      description: 'Wallet Funding',
      amount: 10000,
      type: 'CREDIT',
      date: 'Yesterday',
    },
  ],

  progress: {
    level: 3,
    levelName: 'Scholar',
    xp: 740,
    xpToNextLevel: 1000,
    badges: ['Speedster', '90%+ Scorer'],
  },

  trending: [
    {
      id: '1',
      title: 'JAMB Biology Mock',
      category: 'EXAM',
      usersCount: 3200,
      route: '/dashboard/exams/jamb-biology',
    },
    {
      id: '2',
      title: 'Physics Tutorial Series',
      category: 'VIDEO',
      usersCount: 2100,
      route: '/dashboard/tutorials/physics',
    },
  ],

  announcements: [
    {
      id: '1',
      title: 'JAMB Registration Closing Soon',
      description: 'Hurry! Registration closes in 5 days.',
      type: 'WARNING',
    },
    {
      id: '2',
      title: 'New WAEC Practice Added',
      description: 'New Mathematics past questions uploaded.',
      type: 'INFO',
    },
  ],

  resources: {
    totalPastQuestions: 1200,
    totalVideos: 340,
    totalNotes: 890,
    totalProjects: 210,
  },

  leaderboard: [
    { id: '1', name: 'Adebayo S.', score: 98 },
    { id: '2', name: 'Chioma E.', score: 95 },
    { id: '3', name: 'Musa K.', score: 93 },
  ],
};
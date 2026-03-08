import { dummyDashboardData } from '@/types/dashboard.dummy';
import { DashboardData } from '@/types/dashboard.types';

const USE_DUMMY_DATA =
  process.env.NEXT_PUBLIC_USE_DUMMY_DASHBOARD === 'true';

const delay = (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const DashboardService = {
  async getDashboardData(): Promise<DashboardData> {
    if (USE_DUMMY_DATA) {
      await delay(700);
      return dummyDashboardData;
    }

    const res = await fetch('/api/dashboard');
    if (!res.ok) throw new Error('Failed to fetch dashboard');
    return res.json();
  },

  async getUserStats() {
    const data = await this.getDashboardData();
    return data.stats;
  },

  async getContinueLearning() {
    const data = await this.getDashboardData();
    return data.continueLearning;
  },

  async getRecommendedExams() {
    const data = await this.getDashboardData();
    return data.recommendedExams;
  },

  async getWalletActivity() {
    const data = await this.getDashboardData();
    return data.walletActivity;
  },

  async getProgress() {
    const data = await this.getDashboardData();
    return data.progress;
  },

  async getTrending() {
    const data = await this.getDashboardData();
    return data.trending;
  },

  async getAnnouncements() {
    const data = await this.getDashboardData();
    return data.announcements;
  },

  async getResources() {
    const data = await this.getDashboardData();
    return data.resources;
  },

  async getLeaderboard() {
    const data = await this.getDashboardData();
    return data.leaderboard;
  },
};
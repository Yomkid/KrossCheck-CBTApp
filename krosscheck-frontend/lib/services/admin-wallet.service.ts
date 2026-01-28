// lib/services/admin-wallet.service.ts (COMPLETE)
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================

export interface DashboardOverview {
  wallets: {
    total: number;
    active: number;
    suspended: number;
  };
  balance: {
    total: number;
    currency: string;
  };
  today: {
    transactionCount: number;
    transactionVolume: number;
  };
  alerts: {
    pendingTransactions: number;
  };
}

export interface WalletUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  wallet?: {
    id: string;
    balance: number;
    status: 'ACTIVE' | 'SUSPENDED';
  };
}

export interface UserWalletDetails {
  wallet: {
    id: string;
    balance: number;
    currency: string;
    status: 'ACTIVE' | 'SUSPENDED';
    limits: {
      maxBalance: number;
      maxTransaction: number;
      dailyLimit: number;
    };
    lockInfo?: {
      reason: string;
      lockedAt: string;
    };
    createdAt: string;
    updatedAt: string;
  };
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string;
    joinedAt: string;
  };
  statistics: {
    totalCredit: number;
    totalDebit: number;
    transactionCount: number;
  };
}

export interface AdminTransaction {
  id: string;
  reference: string;
  type: 'CREDIT' | 'DEBIT';
  category: string;
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  status: 'PENDING' | 'PAID' | 'FAILED';
  narration?: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
    name: string;
    phone?: string;
  };
  meta?: any;
}

export interface ManualCreditDto {
  amount: number;
  reason: string;
  category?: string;
  sendNotification?: boolean;
}

export interface ManualDebitDto {
  amount: number;
  reason: string;
  category?: string;
  sendNotification?: boolean;
}

export interface TransactionStatistics {
  total: number;
  byType: {
    credits: { count: number; amount: number };
    debits: { count: number; amount: number };
  };
  byStatus: {
    paid: number;
    pending: number;
    failed: number;
  };
  netFlow: number;
}

export interface DailyReport {
  date: string;
  summary: TransactionStatistics;
  byCategory: Array<{
    category: string;
    count: number;
    amount: number;
  }>;
}

export interface MonthlyReport {
  period: string;
  summary: TransactionStatistics;
  daily: Array<{
    date: string;
  } & TransactionStatistics>;
}

// ==================== ADMIN WALLET SERVICE ====================

export const adminWalletService = {
  // ========== DASHBOARD & OVERVIEW ==========

  /**
   * Get admin dashboard overview
   */
  async getDashboard(): Promise<DashboardOverview> {
    const { data } = await apiClient.get('/admin/wallet/dashboard');
    return data;
  },

  /**
   * Get recent transactions across all users
   */
  async getRecentTransactions(limit: number = 20): Promise<AdminTransaction[]> {
    const { data } = await apiClient.get('/admin/wallet/recent-transactions', {
      params: { limit },
    });
    return data.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount),
      balanceBefore: parseFloat(tx.balanceBefore),
      balanceAfter: parseFloat(tx.balanceAfter),
    }));
  },

  /**
   * Get all wallets with filters
   */
  async getWallets(filters?: {
    status?: string;
    minBalance?: number;
    maxBalance?: number;
    limit?: number;
    skip?: number;
  }) {
    const { data } = await apiClient.get('/admin/wallet/wallets', {
      params: filters,
    });
    return data;
  },

  // ========== USER SEARCH & MANAGEMENT ==========

  /**
   * Search users by email, phone, or wallet ID
   */
  async searchUsers(query: string): Promise<WalletUser[]> {
    const { data } = await apiClient.get('/admin/wallet/search-users', {
      params: { q: query },
    });
    return data;
  },

  /**
   * Get user wallet details
   */
  async getUserWallet(userId: string): Promise<UserWalletDetails> {
    const { data } = await apiClient.get(`/admin/wallet/user/${userId}`);
    return {
      ...data,
      wallet: {
        ...data.wallet,
        balance: parseFloat(data.wallet.balance),
        limits: {
          maxBalance: parseFloat(data.wallet.limits.maxBalance),
          maxTransaction: parseFloat(data.wallet.limits.maxTransaction),
          dailyLimit: parseFloat(data.wallet.limits.dailyLimit),
        },
      },
      statistics: {
        totalCredit: parseFloat(data.statistics.totalCredit),
        totalDebit: parseFloat(data.statistics.totalDebit),
        transactionCount: data.statistics.transactionCount,
      },
    };
  },

  /**
   * Get user transaction history
   */
  async getUserTransactions(
    userId: string,
    filters?: {
      limit?: number;
      skip?: number;
      status?: string;
      type?: 'CREDIT' | 'DEBIT';
      category?: string;
    }
  ) {
    const { data } = await apiClient.get(`/admin/wallet/user/${userId}/transactions`, {
      params: filters,
    });
    return {
      ...data,
      transactions: data.transactions.map((tx: any) => ({
        ...tx,
        amount: parseFloat(tx.amount),
        balanceBefore: parseFloat(tx.balanceBefore),
        balanceAfter: parseFloat(tx.balanceAfter),
      })),
    };
  },

  // ========== WALLET MANAGEMENT ACTIONS ==========

  /**
   * Lock/suspend a wallet
   */
  async lockWallet(userId: string, reason: string) {
    const { data } = await apiClient.post(`/admin/wallet/user/${userId}/lock`, { reason });
    return data;
  },

  /**
   * Unlock/activate a wallet
   */
  async unlockWallet(userId: string) {
    const { data } = await apiClient.post(`/admin/wallet/user/${userId}/unlock`);
    return data;
  },

  /**
   * Update wallet limits
   */
  async updateWalletLimits(
    userId: string,
    limits: {
      maxBalance?: number;
      maxTransaction?: number;
      dailyLimit?: number;
    }
  ) {
    const { data } = await apiClient.put(`/admin/wallet/user/${userId}/limits`, limits);
    return data;
  },

  // ========== MANUAL OPERATIONS ==========

  /**
   * Manually credit a user's wallet
   */
  async manualCredit(userId: string, dto: ManualCreditDto) {
    const { data } = await apiClient.post(`/admin/wallet/user/${userId}/credit`, dto);
    return data;
  },

  /**
   * Manually debit a user's wallet
   */
  async manualDebit(userId: string, dto: ManualDebitDto) {
    const { data } = await apiClient.post(`/admin/wallet/user/${userId}/debit`, dto);
    return data;
  },

  /**
   * Reverse a transaction
   */
  async reverseTransaction(transactionId: string, reason: string) {
    const { data } = await apiClient.post(`/admin/wallet/transaction/${transactionId}/reverse`, {
      reason,
    });
    return data;
  },

  // ========== TRANSACTION MANAGEMENT ==========

  /**
   * Get all transactions with filters
   */
  async getTransactions(filters?: {
    userId?: string;
    status?: string;
    type?: 'CREDIT' | 'DEBIT';
    category?: string;
    reference?: string;
    minAmount?: number;
    maxAmount?: number;
    fromDate?: string;
    toDate?: string;
    limit?: number;
    skip?: number;
  }) {
    const { data } = await apiClient.get('/admin/wallet/transactions', {
      params: filters,
    });
    return {
      ...data,
      transactions: data.transactions.map((tx: any) => ({
        ...tx,
        amount: parseFloat(tx.amount),
        balanceBefore: parseFloat(tx.balanceBefore),
        balanceAfter: parseFloat(tx.balanceAfter),
      })),
    };
  },

  /**
   * Search transactions
   */
  async searchTransactions(query: string, limit?: number) {
    const { data } = await apiClient.get('/admin/wallet/transactions/search', {
      params: { q: query, limit },
    });
    return data.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount),
    }));
  },

  /**
   * Export transactions to CSV
   */
  async exportTransactions(filters?: {
    userId?: string;
    status?: string;
    type?: 'CREDIT' | 'DEBIT';
    category?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<Blob> {
    const response = await apiClient.get('/admin/wallet/transactions/export', {
      params: filters,
      responseType: 'blob',
    });
    return response.data;
  },

  // ========== REPORTS & ANALYTICS ==========

  /**
   * Get transaction statistics
   */
  async getStatistics(filters?: {
    fromDate?: string;
    toDate?: string;
    userId?: string;
  }): Promise<TransactionStatistics> {
    const { data } = await apiClient.get('/admin/wallet/statistics', {
      params: filters,
    });
    return {
      ...data,
      byType: {
        credits: {
          count: data.byType.credits.count,
          amount: parseFloat(data.byType.credits.amount),
        },
        debits: {
          count: data.byType.debits.count,
          amount: parseFloat(data.byType.debits.amount),
        },
      },
      netFlow: parseFloat(data.netFlow),
    };
  },

  /**
   * Get daily report
   */
  async getDailyReport(date?: string): Promise<DailyReport> {
    const { data } = await apiClient.get('/admin/wallet/reports/daily', {
      params: { date },
    });
    return {
      ...data,
      summary: {
        ...data.summary,
        byType: {
          credits: {
            count: data.summary.byType.credits.count,
            amount: parseFloat(data.summary.byType.credits.amount),
          },
          debits: {
            count: data.summary.byType.debits.count,
            amount: parseFloat(data.summary.byType.debits.amount),
          },
        },
        netFlow: parseFloat(data.summary.netFlow),
      },
      byCategory: data.byCategory.map((cat: any) => ({
        ...cat,
        amount: parseFloat(cat.amount),
      })),
    };
  },

  /**
   * Get monthly report
   */
  async getMonthlyReport(year: number, month: number): Promise<MonthlyReport> {
    const { data } = await apiClient.get('/admin/wallet/reports/monthly', {
      params: { year, month },
    });
    return {
      ...data,
      summary: {
        ...data.summary,
        byType: {
          credits: {
            count: data.summary.byType.credits.count,
            amount: parseFloat(data.summary.byType.credits.amount || 0),
          },
          debits: {
            count: data.summary.byType.debits.count,
            amount: parseFloat(data.summary.byType.debits.amount || 0),
          },
        },
        netFlow: parseFloat(data.summary.netFlow || 0),
      },
    };
  },

  // ========== AUDIT LOGS ==========

  /**
   * Get admin action audit logs
   */
  async getAuditLogs(filters?: {
    adminId?: string;
    action?: string;
    entityType?: string;
    limit?: number;
    skip?: number;
  }) {
    const { data } = await apiClient.get('/admin/wallet/audit-logs', {
      params: filters,
    });
    return data;
  },

  // ========== UTILITY METHODS ==========

  /**
   * Format amount for display
   */
  formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount);
  },

  /**
   * Download CSV blob
   */
  downloadCSV(blob: Blob, filename: string) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(url);
  },

  /**
   * Get status badge color
   */
  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      ACTIVE: 'green',
      SUSPENDED: 'red',
      PAID: 'green',
      PENDING: 'yellow',
      FAILED: 'red',
    };
    return colors[status] || 'gray';
  },
};
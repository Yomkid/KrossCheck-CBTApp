// lib/services/wallet.service.ts
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================
export interface Wallet {
  id: string;
  userId: string;
  balance: number; // Decimal from backend will be converted to number
  currency: string;
  status: 'ACTIVE' | 'SUSPENDED';
  createdAt: string;
  updatedAt: string;
  dailyLimit: number;
  lockReason?: string;
  lockedAt?: string;
  maxBalance: number;
  maxTransaction: number;
}

export interface WalletTransaction {
  id: string;
  walletId: string;
  type: 'CREDIT' | 'DEBIT';
  category: 'WALLET_FUNDING' | 'PIN_PURCHASE' | 'CBT_EXAM_PAYMENT' | 'COMMISSION' | 'REFUND' | 'ADMIN_ADJUSTMENT';
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  reference: string;
  status: 'PENDING' | 'PAID' | 'VENDED' | 'FAILED';
  narration?: string;
  meta?: any;
  createdAt: string;
  wallet?: Wallet; // Optional if included from backend
}

export interface FundingResponse {
  authorizationUrl: string;
  accessCode: string;
  reference: string;
}

export interface WalletSummary {
  balance: number;
  currency: string;
  status: 'ACTIVE' | 'SUSPENDED';
  todayDebit: number;
  recentTransactions: WalletTransaction[];
  limits: {
    maxBalance: number;
    maxTransaction: number;
    dailyLimit: number;
  };
  updatedAt: string;
}

export interface PaginatedTransactions {
  data: WalletTransaction[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface FundWalletDto {
  amount: number;
  callbackUrl: string;
}

export interface TodayDebitResponse {
  amount: number;
}

export interface DebugUnlockResponse {
  success: boolean;
  message: string;
  wallet: Wallet;
}

export interface DebugResetResponse {
  success: boolean;
  message: string;
  clearedTransactions: number;
}

// ==================== SERVICE ====================
export const walletService = {
  // ========== WALLET OPERATIONS ==========
  
  /**
   * Get current user's wallet
   */
  async getMyWallet(): Promise<Wallet> {
    const { data } = await apiClient.get('/wallet');
    return {
      ...data,
      balance: parseFloat(data.balance),
      dailyLimit: parseFloat(data.dailyLimit || 0),
      maxBalance: parseFloat(data.maxBalance || 0),
      maxTransaction: parseFloat(data.maxTransaction || 0),
    };
  },

  /**
   * Fund wallet via Paystack
   */
  async fundWallet(fundData: FundWalletDto): Promise<FundingResponse> {
    const { data } = await apiClient.post('/wallet/fund', fundData);
    return data;
  },

  /**
   * Get wallet summary for dashboard
   */
  async getWalletSummary(): Promise<WalletSummary> {
    const { data } = await apiClient.get('/wallet/summary');
    return {
      ...data,
      balance: parseFloat(data.balance),
      todayDebit: parseFloat(data.todayDebit || 0),
      limits: {
        maxBalance: parseFloat(data.limits?.maxBalance || 0),
        maxTransaction: parseFloat(data.limits?.maxTransaction || 0),
        dailyLimit: parseFloat(data.limits?.dailyLimit || 0),
      },
    };
  },

  // ========== TRANSACTION OPERATIONS ==========

  /**
   * Get paginated transactions
   */
  async getTransactions(
    limit: number = 10,
    page: number = 1
  ): Promise<WalletTransaction[]> {
    const { data } = await apiClient.get('/wallet/transactions', {
      params: { limit, page }
    });
    
    // Transform decimal fields to numbers
    return data.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount),
      balanceBefore: parseFloat(tx.balanceBefore),
      balanceAfter: parseFloat(tx.balanceAfter),
    }));
  },

  /**
   * Get single transaction by ID or reference
   */
  async getTransaction(transactionId: string): Promise<WalletTransaction> {
    const { data } = await apiClient.get(`/wallet/transactions/${transactionId}`);
    return {
      ...data,
      amount: parseFloat(data.amount),
      balanceBefore: parseFloat(data.balanceBefore),
      balanceAfter: parseFloat(data.balanceAfter),
    };
  },

  /**
   * Get today's total debit
   */
  async getTodayDebit(): Promise<TodayDebitResponse> {
    const { data } = await apiClient.get('/wallet/today-debit');
    return {
      amount: parseFloat(data || 0),
    };
  },

  /**
   * Get recent transactions (last X minutes)
   */
  async getRecentTransactions(minutes: number = 5): Promise<WalletTransaction[]> {
    const { data } = await apiClient.get('/wallet/recent', {
      params: { minutes }
    });
    
    return data.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount),
      balanceBefore: parseFloat(tx.balanceBefore),
      balanceAfter: parseFloat(tx.balanceAfter),
    }));
  },

  /**
   * Get failed transactions (last X hours)
   */
  async getFailedTransactions(hours: number = 1): Promise<WalletTransaction[]> {
    const { data } = await apiClient.get('/wallet/failed', {
      params: { hours }
    });
    
    return data.map((tx: any) => ({
      ...tx,
      amount: parseFloat(tx.amount),
      balanceBefore: parseFloat(tx.balanceBefore),
      balanceAfter: parseFloat(tx.balanceAfter),
    }));
  },

  // ========== DEBUG/DEVELOPMENT ENDPOINTS ==========

  /**
   * Unlock wallet (development only)
   */
  async unlockWallet(): Promise<DebugUnlockResponse> {
    const { data } = await apiClient.post('/wallet/debug/unlock');
    return {
      ...data,
      wallet: {
        ...data.wallet,
        balance: parseFloat(data.wallet.balance),
        dailyLimit: parseFloat(data.wallet.dailyLimit || 0),
        maxBalance: parseFloat(data.wallet.maxBalance || 0),
        maxTransaction: parseFloat(data.wallet.maxTransaction || 0),
      },
    };
  },

  /**
   * Reset wallet for testing (development only)
   */
  async resetWalletForTesting(): Promise<DebugResetResponse> {
    const { data } = await apiClient.post('/wallet/debug/reset-for-testing');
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
   * Check if wallet is locked
   */
  isWalletLocked(wallet: Wallet): boolean {
    return wallet.status === 'SUSPENDED';
  },

  /**
   * Get wallet status badge color
   */
  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      ACTIVE: 'green',
      SUSPENDED: 'red',
    };
    return colors[status] || 'gray';
  },

  /**
   * Get transaction type color
   */
  getTransactionTypeColor(type: string): string {
    return type === 'CREDIT' ? 'green' : 'red';
  },
};
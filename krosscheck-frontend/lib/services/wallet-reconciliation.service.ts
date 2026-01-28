// lib/services/wallet-reconciliation.service.ts (FRONTEND)
import apiClient from '@/lib/api/client';

// ==================== INTERFACES ====================

export interface ReconciliationResult {
  success: boolean;
  reference: string;
  status: 'credited' | 'already_processed' | 'payment_failed' | 'not_found' | 'not_wallet_funding';
  amount?: number;
  message: string;
  userId?: string;
  userEmail?: string;
}

export interface BulkReconciliationResponse {
  success: boolean;
  message: string;
  results: ReconciliationResult[];
  summary: {
    total: number;
    credited: number;
    alreadyProcessed: number;
    failed: number;
    notWalletFunding: number;
    totalAmountCredited: number;
  };
}

export interface ReconciliationReport {
  totalTransactions: number;
  totalAmount: number;
  normalTransactions: number;
  normalAmount: number;
  reconciledTransactions: number;
  reconciledAmount: number;
  dateRange: {
    from?: string;
    to?: string;
  };
}

export interface ReconciledTransaction {
  id: string;
  reference: string;
  amount: number;
  userId: string;
  userEmail: string;
  userName: string;
  reconciledAt?: string;
  paidAt?: string;
  channel?: string;
  createdAt: string;
}

// ==================== RECONCILIATION SERVICE ====================

export const reconciliationService = {
  // ========== RECONCILIATION OPERATIONS ==========

  /**
   * Verify and credit a single payment
   */
  async verifyPayment(reference: string): Promise<ReconciliationResult> {
    const { data } = await apiClient.post('/wallet/reconciliation/verify-payment', {
      reference,
    });
    return data;
  },

  /**
   * Bulk reconciliation for a date range
   */
  async bulkReconcile(fromDate: string, toDate: string): Promise<BulkReconciliationResponse> {
    const { data } = await apiClient.post('/wallet/reconciliation/bulk-reconcile', {
      fromDate,
      toDate,
    });
    return {
      ...data,
      summary: {
        ...data.summary,
        totalAmountCredited: parseFloat(data.summary.totalAmountCredited || 0),
      },
    };
  },

  /**
   * Get reconciliation report
   */
  async getReport(filters?: {
    fromDate?: string;
    toDate?: string;
  }): Promise<ReconciliationReport> {
    const { data } = await apiClient.get('/wallet/reconciliation/report', {
      params: filters,
    });
    return {
      ...data,
      totalAmount: parseFloat(data.totalAmount || 0),
      normalAmount: parseFloat(data.normalAmount || 0),
      reconciledAmount: parseFloat(data.reconciledAmount || 0),
    };
  },

  /**
   * Get list of reconciled transactions
   */
  async getReconciledList(params?: {
    limit?: number;
    page?: number;
  }): Promise<{
    transactions: ReconciledTransaction[];
    pagination: {
      page: number;
      limit: number;
      total: number;
    };
  }> {
    const { data } = await apiClient.get('/wallet/reconciliation/reconciled-list', {
      params,
    });
    return {
      ...data,
      transactions: data.transactions.map((tx: any) => ({
        ...tx,
        amount: parseFloat(tx.amount),
      })),
    };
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
   * Get status badge color
   */
  getStatusColor(status: string): string {
    const colors: Record<string, string> = {
      credited: 'green',
      already_processed: 'blue',
      payment_failed: 'red',
      not_found: 'gray',
      not_wallet_funding: 'yellow',
    };
    return colors[status] || 'gray';
  },

  /**
   * Get status label
   */
  getStatusLabel(status: string): string {
    const labels: Record<string, string> = {
      credited: 'Credited',
      already_processed: 'Already Processed',
      payment_failed: 'Payment Failed',
      not_found: 'Not Found',
      not_wallet_funding: 'Not Wallet Funding',
    };
    return labels[status] || status;
  },
};
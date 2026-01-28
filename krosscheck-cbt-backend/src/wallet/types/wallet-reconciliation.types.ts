// wallet-reconciliation.types.ts
/**
 * Result of a single reconciliation attempt
 */
export interface ReconciliationResult {
  reference: string;
  status: 'credited' | 'already_processed' | 'payment_failed' | 'not_found' | 'not_wallet_funding';
  amount?: number;
  message: string;
  userId?: string;
  userEmail?: string;
}

/**
 * Summary of bulk reconciliation
 */
export interface ReconciliationSummary {
  total: number;
  credited: number;
  alreadyProcessed: number;
  failed: number;
  notWalletFunding: number;
  totalAmountCredited: number;
}

/**
 * Complete bulk reconciliation response
 */
export interface BulkReconciliationResponse {
  results: ReconciliationResult[];
  summary: ReconciliationSummary;
}

/**
 * Reconciliation report response
 */
export interface ReconciliationReportResponse {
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

/**
 * Reconciled transaction details
 */
export interface ReconciledTransactionDetail {
  id: string;
  reference: string;
  amount: number;
  userId: string;
  userEmail: string;
  userName: string;
  reconciledAt?: string;
  paidAt?: string;
  channel?: string;
  createdAt: Date;
}
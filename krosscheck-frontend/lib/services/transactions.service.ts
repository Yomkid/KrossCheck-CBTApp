// src/lib/services/transactions.service.ts
import apiClient from '@/lib/api/client';
import { useAuth } from '@/contexts/AuthContext';

export interface Transaction {
  id: string;
  invoiceNumber: string;
  type: 'INVOICE';
  amount: number;
  currency: string;
  status: 'PENDING' | 'PAID' | 'FAILED';
  description: string;
  reference: string;
  
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
  
  organization?: {
    id: string;
    name: string;
    slug: string;
  };

  planName: string;
  planCode: string;

  dueDate: string;
  createdAt: string;
  paidAt?: string;

  paymentDate?: string;
  paymentMethod?: string;
  paymentReference?: string;
  paymentStatus?: string;

  metadata: {
    invoiceId: string;
    subscriptionId?: string;
    userId?: string;
    orgId?: string;
    planName?: string;
  };
}

export interface TransactionFilters {
  type?: string;
  status?: string;
  dateRange?: {
    from: string;
    to: string;
  };
  search?: string;
}

export interface TransactionStats {
  totalRevenue: number;
  totalTransactions: number;
  successfulTransactions: number;
  pendingTransactions: number;
  failedTransactions: number;
  averageTransactionValue: number;
  revenueTrend: number;
}

// Create a service instance that can access the auth context
export const createTransactionsService = () => {
  // This will be used in components where we can access the auth context
  const getOrgId = () => {
    // This should be called within a React component that uses useAuth
    const { org: activeOrg } = useAuth();
    return activeOrg?.id;
  };

  return {
    // Get all transactions with filters
    async getTransactions(filters?: TransactionFilters): Promise<{ items: Transaction[]; total: number }> {
      const orgId = getOrgId();
      if (!orgId) throw new Error('No organization selected');
      
      const { data } = await apiClient.get(`/orgs/${orgId}/transactions`, { params: filters });
      return data;
    },

    // Get transaction statistics
    async getTransactionStats(filters?: TransactionFilters): Promise<TransactionStats> {
      const orgId = getOrgId();
      if (!orgId) throw new Error('No organization selected');
      
      const { data } = await apiClient.get(`/orgs/${orgId}/transactions/stats`, { params: filters });
      return data;
    },

    // Export transactions to CSV
    async exportTransactionsCsv(filters?: TransactionFilters): Promise<Blob> {
      const orgId = getOrgId();
      if (!orgId) throw new Error('No organization selected');
      
      const { data } = await apiClient.get(`/orgs/${orgId}/transactions/export/csv`, {
        params: filters,
        responseType: 'blob'
      });
      return data;
    },

    // Export transactions to Excel
    async exportTransactionsExcel(filters?: TransactionFilters): Promise<Blob> {
      const orgId = getOrgId();
      if (!orgId) throw new Error('No organization selected');
      
      const { data } = await apiClient.get(`/orgs/${orgId}/transactions/export/xlsx`, {
        params: filters,
        responseType: 'blob'
      });
      return data;
    },

    // Get single transaction
    async getTransaction(transactionId: string): Promise<Transaction> {
      const orgId = getOrgId();
      if (!orgId) throw new Error('No organization selected');
      
      const { data } = await apiClient.get(`/orgs/${orgId}/transactions/${transactionId}`);
      return data;
    }
  };
};

// For components that can't use hooks directly, export a function that requires orgId
export const transactionsService = {
  // Get all transactions with filters
  async getTransactions(orgId: string, filters?: TransactionFilters): Promise<{ items: Transaction[]; total: number }> {
    const { data } = await apiClient.get(`/orgs/${orgId}/transactions`, { params: filters });
    return data;
  },

  // Get transaction statistics
  async getTransactionStats(orgId: string, filters?: TransactionFilters): Promise<TransactionStats> {
    const { data } = await apiClient.get(`/orgs/${orgId}/transactions/stats`, { params: filters });
    return data;
  },

  // Export transactions to CSV
  async exportTransactionsCsv(orgId: string, filters?: TransactionFilters): Promise<Blob> {
    const { data } = await apiClient.get(`/orgs/${orgId}/transactions/export/csv`, {
      params: filters,
      responseType: 'blob'
    });
    return data;
  },

  // Export transactions to Excel
  async exportTransactionsExcel(orgId: string, filters?: TransactionFilters): Promise<Blob> {
    const { data } = await apiClient.get(`/orgs/${orgId}/transactions/export/xlsx`, {
      params: filters,
      responseType: 'blob'
    });
    return data;
  },

  // Get single transaction
  async getTransaction(orgId: string, transactionId: string): Promise<Transaction> {
    const { data } = await apiClient.get(`/orgs/${orgId}/transactions/${transactionId}`);
    return data;
  }
};
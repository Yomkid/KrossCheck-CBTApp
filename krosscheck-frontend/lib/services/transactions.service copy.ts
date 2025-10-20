// src/lib/services/transactions.service.ts
import apiClient from '@/lib/api/client';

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

    // Payment details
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
    amountRange?: {
        min: number;
        max: number;
    };
    userId?: string;
    orgId?: string;
    search?: string;
}

export interface TransactionStats {
    totalRevenue: number;
    totalTransactions: number;
    successfulTransactions: number;
    pendingTransactions: number;
    failedTransactions: number;
    averageTransactionValue: number;
    revenueTrend: number; // percentage
}

export const transactionsService = {
    // Get all transactions with filters
    async getTransactions(filters?: TransactionFilters): Promise<{ transactions: Transaction[]; total: number }> {
        const { data } = await apiClient.get('/transactions', { params: filters });
        return data;
    },

    // Get transaction by ID
    async getTransaction(id: string): Promise<Transaction> {
        const { data } = await apiClient.get(`/transactions/${id}`);
        return data;
    },

    // Get transaction statistics
    async getTransactionStats(filters?: TransactionFilters): Promise<TransactionStats> {
        const { data } = await apiClient.get('/transactions/stats', { params: filters });
        return data;
    },

    // Export transactions to CSV/Excel
    async exportTransactions(filters?: TransactionFilters, format: 'csv' | 'excel' = 'csv'): Promise<Blob> {
        const { data } = await apiClient.get('/transactions/export', {
            params: { ...filters, format },
            responseType: 'blob'
        });
        return data;
    },

    // Get real-time transaction stream (WebSocket/SSE)
    async subscribeToTransactions(callback: (transaction: Transaction) => void) {
        // Implement WebSocket or Server-Sent Events for real-time updates
        // This would connect to your backend real-time endpoint
    }
};
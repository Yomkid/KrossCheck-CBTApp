// /src/lib/services/payment.service.ts
import apiClient from '@/lib/api/client'

export interface WalletBalance {
  balance: number
  currency: string
  status: 'ACTIVE' | 'SUSPENDED'
}

export interface Transaction {
  id: string
  amount: number
  type: 'CREDIT' | 'DEBIT'
  category: string
  status: 'PENDING' | 'PAID' | 'FAILED'
  narration: string
  createdAt: string
}

export const paymentService = {
  wallet: {
    /** Get user's wallet balance */
    getBalance(): Promise<WalletBalance> {
      return apiClient.get('/wallet/summary').then(r => r.data)
    },

    /** Get transaction history */
    getTransactions(params?: { page?: number; limit?: number }): Promise<{ items: Transaction[]; total: number }> {
      return apiClient.get('/wallet/transactions', { params }).then(r => r.data)
    },

    /** Fund wallet (Paystack) */
    fundWallet(amount: number, callbackUrl: string): Promise<{ authorizationUrl: string; reference: string }> {
      return apiClient.post('/wallet/fund', { amount, callbackUrl }).then(r => r.data)
    },
  },
}
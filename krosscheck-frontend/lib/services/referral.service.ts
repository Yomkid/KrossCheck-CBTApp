// lib/services/referral.service.ts

import apiClient from '@/lib/api/client'
import type {
  ReferralLink,
  ReferralEarningsResponse,
  ReferralDashboardResponse,
  WalletSummary,
  CommissionRule,
  ReferrerRole,
} from '@/types/referral'

interface CreateCommissionRuleInput {
  serviceKey: string
  referrerRole: ReferrerRole
  commissionValue: number
}

interface UpdateCommissionRuleInput {
  commissionValue?: number
  isActive?: boolean
}

export const referralAdminService = {
  async list(): Promise<CommissionRule[]> {
    const res = await apiClient.get<CommissionRule[]>(
      '/referral/admin/commission-rules'
    )

    return res.data
  },

  async create(
    input: CreateCommissionRuleInput
  ): Promise<CommissionRule> {
    const res = await apiClient.post<CommissionRule>(
      '/referral/admin/commission-rules',
      input
    )

    return res.data
  },

  async update(
    id: string,
    input: UpdateCommissionRuleInput
  ): Promise<CommissionRule> {
    const res = await apiClient.patch<CommissionRule>(
      `/referral/admin/commission-rules/${id}`,
      input
    )

    return res.data
  },
}

export const referralService = {
  async getMyLink(): Promise<ReferralLink> {
    const res = await apiClient.get<ReferralLink>(
      '/referral/my-link'
    )

    return res.data
  },

  async getMyEarnings(): Promise<ReferralEarningsResponse> {
    const res = await apiClient.get<ReferralEarningsResponse>(
      '/referral/my-earnings'
    )

    return res.data
  },

  async getMyDashboard(): Promise<ReferralDashboardResponse> {
    const res = await apiClient.get<ReferralDashboardResponse>(
      '/referral/my-dashboard'
    )

    return res.data
  },
}

export const walletService = {
  async getSummary(): Promise<WalletSummary> {
    const res = await apiClient.get<WalletSummary>(
      '/wallet/summary'
    )

    return res.data
  },

  async withdraw(): Promise<{ message: string }> {
    const res = await apiClient.post<{ message: string }>(
      '/wallet/withdraw'
    )

    return res.data
  },
}
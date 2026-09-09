// types/referral.ts

export type ReferrerRole = 'REGULAR' | 'AGENT'

export type EarningStatus = 'CREDITED' | 'REVERSED'

export type ReferralStatus = 'REGISTERED' | 'PAID' | 'EXPIRED'

/* =========================================================
   REFERRAL LINK
========================================================= */

export interface ReferralLink {
  referralCode: string
  link: string
}

/* =========================================================
   REFERRAL EARNINGS
========================================================= */

export interface ReferralEarning {
  id: string
  serviceKey: string
  grossAmount: number
  commissionRate: number
  commissionEarned: number
  status: EarningStatus
  createdAt: string

  referee: {
    firstName: string | null
    lastName: string | null
  }
}

export interface ReferralEarningsResponse {
  totalEarned: number
  totalTransactions: number
  earnings: ReferralEarning[]
}

/* =========================================================
   REFERRAL DASHBOARD
========================================================= */

export interface ReferralDashboardStats {
  /**
   * Everyone who registered using this user's referral.
   */
  totalReferrals: number

  /**
   * Unique referred users who have generated
   * at least one credited commission.
   */
  paidReferrals: number

  /**
   * Referred users who have not generated a commission
   * and whose referral relationship is still active.
   */
  pendingReferrals: number

  /**
   * Referred users whose referral relationship expired
   * without generating a credited commission.
   */
  expiredReferrals: number

  /**
   * Percentage of referrals who became paying users.
   */
  conversionRate: number

  /**
   * Total valid referral commission earned.
   */
  totalEarned: number

  /**
   * Number of credited commission transactions.
   *
   * This is NOT the same as totalReferrals.
   */
  totalTransactions: number
}

export interface ReferredUser {
  id: string

  firstName: string | null
  lastName: string | null

  joinedAt: string

  referralExpiresAt: string | null

  status: ReferralStatus

  /**
   * Total commission earned from this particular referral.
   */
  totalEarned: number

  /**
   * Number of commission-generating transactions
   * made by this particular referral.
   */
  totalTransactions: number
}

export interface RecentReferralEarning {
  id: string

  refereeId: string

  referee: {
    id: string
    firstName: string | null
    lastName: string | null
  }

  serviceKey: string

  grossAmount: number

  commissionRate: number

  commissionEarned: number

  status: EarningStatus

  createdAt: string
}

export interface ReferralDashboardResponse {
  stats: ReferralDashboardStats

  referrals: ReferredUser[]

  recentEarnings: RecentReferralEarning[]
}

/* =========================================================
   WALLET
========================================================= */

export interface WalletSummary {
  balance: number
  currency: string
  status: 'ACTIVE' | 'SUSPENDED'
}

/* =========================================================
   COMMISSION RULES
========================================================= */

export interface CommissionRule {
  id: string

  serviceKey: string

  referrerRole: ReferrerRole

  commissionType: 'FLAT' | 'PERCENTAGE'

  commissionValue: number

  isActive: boolean
}

/* =========================================================
   GENERAL
========================================================= */

export interface ActionResult {
  success?: boolean
  error?: string
}
export type ReferrerRole = 'REGULAR' | 'AGENT';

export type EarningStatus = 'CREDITED' | 'WITHDRAWABLE' | 'REVERSED';

export interface ReferralLink {
  referralCode: string;
  link: string;
}

export interface ReferralEarning {
  id: string;
  serviceKey: string;
  grossAmount: number;
  commissionRate: number;
  commissionEarned: number;
  status: EarningStatus;
  createdAt: string; // ISO date string
  referee: {
    firstName: string | null;
    lastName: string | null;
  };
}

export interface ReferralEarningsResponse {
  totalEarned: number;
  earnings: ReferralEarning[];
}

export interface WalletSummary {
  balance: number;
  currency: string;
  status: 'ACTIVE' | 'SUSPENDED';
}

export interface CommissionRule {
  id: string;
  serviceKey: string;
  referrerRole: ReferrerRole;
  commissionType: 'FLAT' | 'PERCENTAGE';
  commissionValue: number;
  isActive: boolean;
}

export interface ActionResult {
  success?: boolean;
  error?: string;
}
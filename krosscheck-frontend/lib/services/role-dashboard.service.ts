import apiClient from '@/lib/api/client'

export interface RoleDashboardOverview {
  scope: 'PLATFORM' | 'ORGANIZATION' | 'PERSONAL'
  organization: { id: string; name: string; slug: string; isSystem: boolean } | null
  role: { id: string; name: string } | null
  isSystemAdmin: boolean
  visibleWidgets: string[]
  widgets: Record<string, Record<string, number>>
  personal: {
    attempts: number
    completedExams: number
    passedExams: number
    failedExams: number
    averageScore: number
    passRate: number
    wallet: { balance: number; currency: string; status: string } | null
    agent: { status: string; kycStatus: string; totalSales: number; totalCommission: number; referralCode: string | null } | null
    creator: { isVerified: boolean; totalEarnings: number; completedOrders: number; averageRating: number; totalReviews: number } | null
    recentResults: Array<{
      id: string; examId: string; examTitle: string; score: number
      percentage: number; passed: boolean; completedAt: string
    }>
  }
  recentActivity: Array<{
    id: string; action: string; entityType: string; createdAt: string; actor: string
  }>
  generatedAt: string
}

export const roleDashboardService = {
  async getOverview(): Promise<RoleDashboardOverview> {
    const response = await apiClient.get('/dashboard/overview')
    return (response.data?.data ?? response.data) as RoleDashboardOverview
  },
}

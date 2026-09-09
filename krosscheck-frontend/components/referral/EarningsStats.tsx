import type { ReferralDashboardStats } from '@/types/referral'

interface EarningsStatsProps {
  stats: ReferralDashboardStats
}

export function EarningsStats({
  stats,
}: EarningsStatsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Total referrals"
        value={stats.totalReferrals}
      />

      <StatCard
        label="Paid referrals"
        value={stats.paidReferrals}
      />

      <StatCard
        label="Pending"
        value={stats.pendingReferrals}
      />

      <StatCard
        label="Expired"
        value={stats.expiredReferrals}
      />

      <StatCard
        label="Conversion rate"
        value={`${stats.conversionRate}%`}
      />

      <StatCard
        label="Total earned"
        value={`₦${stats.totalEarned.toLocaleString()}`}
      />
    </div>
  )
}

interface StatCardProps {
  label: string
  value: string | number
}

function StatCard({
  label,
  value,
}: StatCardProps) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">
        {label}
      </p>

      <p className="mt-1 text-2xl font-semibold">
        {value}
      </p>
    </div>
  )
}
import type {
  RecentReferralEarning,
} from '@/types/referral'

interface EarningsTableProps {
  earnings: RecentReferralEarning[]
}

const STATUS_LABEL: Record<
  RecentReferralEarning['status'],
  string
> = {
  CREDITED: 'Credited',
  REVERSED: 'Reversed',
}

const STATUS_CLASS: Record<
  RecentReferralEarning['status'],
  string
> = {
  CREDITED: 'text-green-600',
  REVERSED: 'text-red-600',
}

function formatServiceKey(
  serviceKey: string
) {
  return serviceKey
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (char) =>
      char.toUpperCase()
    )
}

export function EarningsTable({
  earnings,
}: EarningsTableProps) {
  if (earnings.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="font-medium">
          No referral earnings yet
        </p>

        <p className="mt-1 text-sm text-muted-foreground">
          Earnings will appear here when one of
          your referrals makes an eligible payment.
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left text-muted-foreground">
            <th className="px-4 py-3 font-medium">
              Referee
            </th>

            <th className="px-4 py-3 font-medium">
              Service
            </th>

            <th className="px-4 py-3 font-medium">
              Payment
            </th>

            <th className="px-4 py-3 font-medium">
              Rate
            </th>

            <th className="px-4 py-3 font-medium">
              Commission
            </th>

            <th className="px-4 py-3 font-medium">
              Status
            </th>

            <th className="px-4 py-3 font-medium">
              Date
            </th>
          </tr>
        </thead>

        <tbody>
          {earnings.map((earning) => {
            const fullName =
              [
                earning.referee.firstName,
                earning.referee.lastName,
              ]
                .filter(Boolean)
                .join(' ') || 'KrossCheck User'

            return (
              <tr
                key={earning.id}
                className="border-b last:border-0"
              >
                <td className="px-4 py-3 font-medium">
                  {fullName}
                </td>

                <td className="px-4 py-3">
                  {formatServiceKey(
                    earning.serviceKey
                  )}
                </td>

                <td className="px-4 py-3">
                  ₦
                  {earning.grossAmount.toLocaleString()}
                </td>

                <td className="px-4 py-3">
                  {earning.commissionRate}%
                </td>

                <td className="px-4 py-3 font-medium">
                  ₦
                  {earning.commissionEarned.toLocaleString()}
                </td>

                <td
                  className={`px-4 py-3 font-medium ${
                    STATUS_CLASS[
                      earning.status
                    ]
                  }`}
                >
                  {
                    STATUS_LABEL[
                      earning.status
                    ]
                  }
                </td>

                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(
                    earning.createdAt
                  ).toLocaleDateString()}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
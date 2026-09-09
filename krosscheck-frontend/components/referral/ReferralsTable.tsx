import type { ReferredUser } from '@/types/referral'

interface ReferralsTableProps {
  referrals: ReferredUser[]
}

const STATUS_LABEL: Record<
  ReferredUser['status'],
  string
> = {
  REGISTERED: 'Registered',
  PAID: 'Paid',
  EXPIRED: 'Expired',
}

const STATUS_CLASS: Record<
  ReferredUser['status'],
  string
> = {
  REGISTERED:
    'bg-amber-50 text-amber-700 border-amber-200',

  PAID:
    'bg-green-50 text-green-700 border-green-200',

  EXPIRED:
    'bg-muted text-muted-foreground',
}

export function ReferralsTable({
  referrals,
}: ReferralsTableProps) {
  if (referrals.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-8 text-center">
        <p className="font-medium">
          No referrals yet
        </p>

        <p className="mt-1 text-sm text-muted-foreground">
          Share your referral link to start earning.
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
              Name
            </th>

            <th className="px-4 py-3 font-medium">
              Joined
            </th>

            <th className="px-4 py-3 font-medium">
              Status
            </th>

            <th className="px-4 py-3 font-medium">
              Transactions
            </th>

            <th className="px-4 py-3 font-medium">
              Earned
            </th>
          </tr>
        </thead>

        <tbody>
          {referrals.map((referral) => {
            const fullName =
              [
                referral.firstName,
                referral.lastName,
              ]
                .filter(Boolean)
                .join(' ') || 'KrossCheck User'

            return (
              <tr
                key={referral.id}
                className="border-b last:border-0"
              >
                <td className="px-4 py-3 font-medium">
                  {fullName}
                </td>

                <td className="px-4 py-3 text-muted-foreground">
                  {new Date(
                    referral.joinedAt
                  ).toLocaleDateString()}
                </td>

                <td className="px-4 py-3">
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${
                      STATUS_CLASS[
                        referral.status
                      ]
                    }`}
                  >
                    {
                      STATUS_LABEL[
                        referral.status
                      ]
                    }
                  </span>
                </td>

                <td className="px-4 py-3">
                  {referral.totalTransactions}
                </td>

                <td className="px-4 py-3 font-medium">
                  ₦
                  {referral.totalEarned.toLocaleString()}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
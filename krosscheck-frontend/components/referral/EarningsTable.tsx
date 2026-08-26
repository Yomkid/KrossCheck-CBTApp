import type { ReferralEarning } from '@/types/referral';

const STATUS_LABEL: Record<ReferralEarning['status'], string> = {
  CREDITED: 'Processing',
  WITHDRAWABLE: 'Available',
  REVERSED: 'Reversed',
};

const STATUS_CLASS: Record<ReferralEarning['status'], string> = {
  CREDITED: 'text-amber-600',
  WITHDRAWABLE: 'text-green-600',
  REVERSED: 'text-red-600',
};

interface EarningsTableProps {
  earnings: ReferralEarning[];
}

export function EarningsTable({ earnings }: EarningsTableProps) {
  if (earnings.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No referral earnings yet — share your link above to get started.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-muted/50 text-left text-muted-foreground">
            <th className="px-4 py-2 font-medium">Referee</th>
            <th className="px-4 py-2 font-medium">Service</th>
            <th className="px-4 py-2 font-medium">Rate</th>
            <th className="px-4 py-2 font-medium">Earned</th>
            <th className="px-4 py-2 font-medium">Status</th>
            <th className="px-4 py-2 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {earnings.map((earning) => (
            <tr key={earning.id} className="border-b last:border-0">
              <td className="px-4 py-2">
                {earning.referee.firstName} {earning.referee.lastName}
              </td>
              <td className="px-4 py-2">{earning.serviceKey}</td>
              <td className="px-4 py-2">{earning.commissionRate}%</td>
              <td className="px-4 py-2">₦{earning.commissionEarned.toLocaleString()}</td>
              <td className={`px-4 py-2 ${STATUS_CLASS[earning.status]}`}>
                {STATUS_LABEL[earning.status]}
              </td>
              <td className="px-4 py-2 text-muted-foreground">
                {new Date(earning.createdAt).toLocaleDateString()}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
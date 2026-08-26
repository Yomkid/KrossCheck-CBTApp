interface EarningsStatsProps {
  totalEarned: number;
  count: number;
}

export function EarningsStats({ totalEarned, count }: EarningsStatsProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Total earned</p>
        <p className="text-2xl font-semibold">₦{totalEarned.toLocaleString()}</p>
      </div>
      <div className="rounded-lg border p-4">
        <p className="text-sm text-muted-foreground">Referrals paid</p>
        <p className="text-2xl font-semibold">{count}</p>
      </div>
    </div>
  );
}
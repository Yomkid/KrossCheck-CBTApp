// src/components/wallet/TransactionList.tsx
import { WalletTransaction } from '@/lib/services/wallet.service';
import { TransactionCard } from './TransactionCard';
import { Skeleton } from '@/components/ui/skeleton';

interface TransactionListProps {
  transactions: WalletTransaction[];
  loading?: boolean;
  showViewAll?: boolean;
  onTransactionClick?: (transaction: WalletTransaction) => void;
}

export function TransactionList({ 
  transactions, 
  loading = false, 
  showViewAll = true,
  onTransactionClick 
}: TransactionListProps) {
  
  if (loading) {
    return (
      <div className="space-y-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
            <Skeleton className="h-12 w-12 rounded-full" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-4 w-1/4" />
              <Skeleton className="h-4 w-1/2" />
            </div>
            <Skeleton className="h-4 w-20" />
          </div>
        ))}
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-muted-foreground">No transactions found</p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {transactions.map((transaction) => (
        <TransactionCard
          key={transaction.id}
          transaction={transaction}
          onClick={() => onTransactionClick?.(transaction)}
        />
      ))}
    </div>
  );
} 
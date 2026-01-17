// src/wallet/components/TransactionCard.tsx
import { walletService, WalletTransaction } from '@/lib/services/wallet.service';
import { cn } from '@/lib/utils';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  CheckCircle, 
  Clock, 
  XCircle,
  ExternalLink 
} from 'lucide-react';

interface TransactionCardProps {
  transaction: WalletTransaction;
  onClick?: () => void;
  className?: string;
}

export function TransactionCard({ transaction, onClick, className }: TransactionCardProps) {
  const isCredit = transaction.type === 'CREDIT';
  const statusIcons = {
    PENDING: Clock,
    PAID: CheckCircle,
    VENDED: CheckCircle,
    FAILED: XCircle,
  };
  
  const StatusIcon = statusIcons[transaction.status] || Clock;
  
  const statusColors = {
    PENDING: 'text-yellow-600 bg-yellow-50',
    PAID: 'text-green-600 bg-green-50',
    VENDED: 'text-blue-600 bg-blue-50',
    FAILED: 'text-red-600 bg-red-50',
  };

  const typeColors = {
    CREDIT: 'text-green-600',
    DEBIT: 'text-red-600',
  };

  return (
    <div
      className={cn(
        'flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      <div className="flex items-center space-x-4 flex-1">
        {/* Icon */}
        <div className={cn(
          'p-3 rounded-full',
          isCredit ? 'bg-green-100' : 'bg-red-100'
        )}>
          {isCredit ? (
            <ArrowDownCircle className="h-6 w-6 text-green-600" />
          ) : (
            <ArrowUpCircle className="h-6 w-6 text-red-600" />
          )}
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-1">
            <h4 className="font-medium truncate">
              {transaction.narration || transaction.category.replace('_', ' ')}
            </h4>
            <span className={cn('font-bold', typeColors[transaction.type])}>
              {isCredit ? '+' : '-'}{walletService.formatAmount(transaction.amount)}
            </span>
          </div>
          
          <div className="flex items-center gap-4 text-sm text-muted-foreground">
            <span className="truncate">Ref: {transaction.reference}</span>
            <span>•</span>
            <span>{new Date(transaction.createdAt).toLocaleDateString()}</span>
            <span>•</span>
            <div className={cn(
              'inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs',
              statusColors[transaction.status]
            )}>
              <StatusIcon className="h-3 w-3" />
              {transaction.status}
            </div>
          </div>
        </div>
      </div>

      {/* Action */}
      <ExternalLink className="h-4 w-4 text-gray-400 ml-4" />
    </div>
  );
}
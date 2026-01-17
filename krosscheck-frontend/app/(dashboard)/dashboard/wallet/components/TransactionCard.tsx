// src/wallet/components/TransactionCard.tsx
import { walletService, WalletTransaction } from '@/lib/services/wallet.service';
import { cn } from '@/lib/utils';
import { 
  ArrowDownCircle, 
  ArrowUpCircle, 
  CheckCircle, 
  Clock, 
  XCircle,
  ChevronRight,
  Wallet,
  CreditCard,
  Shield,
  RotateCcw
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
  
  const statusConfig = {
    PENDING: { 
      label: 'Pending', 
      color: 'text-amber-700 bg-amber-50 border-amber-200' 
    },
    PAID: { 
      label: 'Completed', 
      color: 'text-emerald-700 bg-emerald-50 border-emerald-200' 
    },
    VENDED: { 
      label: 'Completed', 
      color: 'text-blue-700 bg-blue-50 border-blue-200' 
    },
    FAILED: { 
      label: 'Failed', 
      color: 'text-red-700 bg-red-50 border-red-200' 
    },
  };

  // Category icons and labels
  const categoryConfig = {
    WALLET_FUNDING: { icon: Wallet, label: 'Wallet Funding', color: 'emerald' },
    PIN_PURCHASE: { icon: Shield, label: 'PIN Purchase', color: 'blue' },
    CBT_EXAM_PAYMENT: { icon: CreditCard, label: 'Exam Payment', color: 'purple' },
    COMMISSION: { icon: ArrowDownCircle, label: 'Commission', color: 'green' },
    REFUND: { icon: RotateCcw, label: 'Refund', color: 'amber' },
    ADMIN_ADJUSTMENT: { icon: Wallet, label: 'Adjustment', color: 'slate' },
  };

  const categoryInfo = categoryConfig[transaction.category] || categoryConfig.WALLET_FUNDING;
  const CategoryIcon = categoryInfo.icon;

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInHours = (now.getTime() - date.getTime()) / (1000 * 60 * 60);
    
    if (diffInHours < 24) {
      return date.toLocaleTimeString('en-NG', { 
        hour: 'numeric', 
        minute: '2-digit',
        hour12: true 
      });
    } else if (diffInHours < 48) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-NG', { 
        month: 'short', 
        day: 'numeric' 
      });
    }
  };

  return (
    <div
      className={cn(
        'group flex items-center gap-4 p-4 rounded-xl border border-slate-200 hover:border-slate-300 hover:shadow-sm transition-all cursor-pointer bg-white',
        className
      )}
      onClick={onClick}
    >
      {/* Category Icon */}
      <div className={cn(
        'flex-shrink-0 p-3 rounded-xl transition-colors',
        isCredit 
          ? 'bg-emerald-50 text-emerald-600 group-hover:bg-emerald-100' 
          : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
      )}>
        <CategoryIcon className="h-5 w-5" />
      </div>

      {/* Transaction Details */}
      <div className="flex-1 min-w-0">
        {/* Title and Amount Row */}
        <div className="flex items-start justify-between gap-4 mb-1">
          <div className="flex-1 min-w-0">
            <h4 className="font-medium text-slate-900 truncate text-sm md:text-base">
              {transaction.narration || categoryInfo.label}
            </h4>
            <p className="text-xs text-slate-500 truncate">
              {formatDate(transaction.createdAt)}
            </p>
          </div>
          
          <div className="flex-shrink-0 text-right">
            <p className={cn(
              'font-semibold text-sm md:text-base',
              isCredit ? 'text-emerald-600' : 'text-slate-900'
            )}>
              {isCredit ? '+' : '-'}{walletService.formatAmount(transaction.amount)}
            </p>
          </div>
        </div>
        
        {/* Status and Reference Row */}
        <div className="flex items-center gap-2 mt-2">
          <div className={cn(
            'inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium border',
            statusConfig[transaction.status].color
          )}>
            <StatusIcon className="h-3 w-3" />
            {statusConfig[transaction.status].label}
          </div>
          
          <span className="text-xs text-slate-400 truncate hidden md:inline">
            {transaction.reference}
          </span>
        </div>
      </div>

      {/* Chevron */}
      <ChevronRight className="h-5 w-5 text-slate-400 group-hover:text-slate-600 transition-colors flex-shrink-0" />
    </div>
  );
}
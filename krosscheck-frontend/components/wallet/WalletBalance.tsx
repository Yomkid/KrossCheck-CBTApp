// src/components/wallet/WalletBalance.tsx
'use client';

import { useState, useEffect } from 'react';
import { Eye, EyeOff, WalletIcon, Zap, RefreshCw } from 'lucide-react';
import { walletService } from '@/lib/services/wallet.service';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

export type WalletBalanceProps = {
  /**
   * Whether to show the balance blurred/hidden initially
   */
  hideBalanceInitially?: boolean;
  
  /**
   * Show/hide toggle button
   */
  showToggle?: boolean;
  
  /**
   * Show refresh button
   */
  showRefresh?: boolean;
  
  /**
   * Show wallet icon
   */
  showIcon?: boolean;
  
  /**
   * Show account holder name
   */
  showAccountName?: boolean;
  
  /**
   * Show wallet status badge
   */
  showStatus?: boolean;
  
  /**
   * Custom CSS classes
   */
  className?: string;
  
  /**
   * Size variant
   */
  size?: 'sm' | 'md' | 'lg';
  
  /**
   * Style variant
   */
  variant?: 'default' | 'card' | 'minimal';
  
  /**
   * Custom formatter for balance
   */
  formatBalance?: (amount: number) => string;
  
  /**
   * Auto-refresh interval in milliseconds
   */
  autoRefresh?: number;
};

export default function WalletBalance({
  hideBalanceInitially = false,
  showToggle = true,
  showRefresh = true,
  showIcon = true,
  showAccountName = false,
  showStatus = false,
  className,
  size = 'md',
  variant = 'default',
  formatBalance,
  autoRefresh,
}: WalletBalanceProps) {
  const { user } = useAuth();
  const [balance, setBalance] = useState<number | null>(null);
  const [wallet, setWallet] = useState<any>(null);
  const [isHidden, setIsHidden] = useState(hideBalanceInitially);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchBalance = async () => {
    try {
      const walletData = await walletService.getMyWallet();
      setWallet(walletData);
      setBalance(walletData.balance);
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error);
      toast.error('Failed to load wallet balance');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchBalance();
  }, []);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      fetchBalance();
    }, autoRefresh);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchBalance();
  };

  const toggleBalanceVisibility = () => {
    setIsHidden(!isHidden);
  };

  // Default formatter
  const defaultFormatBalance = (amount: number) => {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 2,
    }).format(amount);
  };

  const format = formatBalance || defaultFormatBalance;

  const getBalanceDisplay = () => {
    if (loading) return 'Loading...';
    if (balance === null) return '--.--';
    
    if (isHidden) {
      // Create blurred/masked balance
      const amountStr = format(balance);
      const [currency, ...numbers] = amountStr.split(/\s+/);
      const maskedNumbers = numbers.join('').replace(/[0-9]/g, '•');
      return `${currency} ${maskedNumbers}`;
    }
    
    return format(balance);
  };

  const getAccountName = () => {
    if (user?.firstName && user?.lastName) {
      return `${user.firstName} ${user.lastName}`;
    }
    return user?.email?.split('@')[0] || 'Account Holder';
  };

  // Size classes
  const sizeClasses = {
    sm: {
      text: 'text-lg font-semibold',
      icon: 'h-4 w-4',
      container: 'gap-2',
    },
    md: {
      text: 'text-2xl font-bold',
      icon: 'h-5 w-5',
      container: 'gap-3',
    },
    lg: {
      text: 'text-3xl font-bold',
      icon: 'h-6 w-6',
      container: 'gap-4',
    },
  };

  // Variant classes
  const variantClasses = {
    default: 'bg-transparent',
    card: 'bg-white rounded-xl p-4 border border-slate-200 shadow-sm',
    minimal: 'bg-slate-50 rounded-lg p-3',
  };

  if (loading && !refreshing) {
    return (
      <div className={cn('flex items-center gap-3', className)}>
        {showIcon && <Skeleton className="h-5 w-5 rounded" />}
        <div className="space-y-2">
          <Skeleton className="h-6 w-32" />
          {showAccountName && <Skeleton className="h-4 w-24" />}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      'flex items-center',
      variantClasses[variant],
      className
    )}>
      {showIcon && (
        <div className={cn(
          'flex items-center justify-center rounded-lg bg-gradient-to-br from-slate-900 to-slate-700',
          size === 'sm' ? 'p-1.5' : 'p-2'
        )}>
          <Zap className={cn(
            sizeClasses[size].icon,
            'text-blue-500'
          )} />
        </div>
      )}

      <div className={cn('flex flex-col', showIcon ? 'ml-3' : '')}>
        <div className={cn('flex items-center gap-2', sizeClasses[size].container)}>
          <span className={cn(
            sizeClasses[size].text,
            isHidden ? 'blur-[5px] select-none' : '',
            'text-slate-900'
          )}>
            {getBalanceDisplay()}
          </span>

          <div className="flex items-center gap-1">
            {showToggle && (
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleBalanceVisibility}
                className="h-7 w-7 rounded-full"
                aria-label={isHidden ? 'Show balance' : 'Hide balance'}
              >
                {isHidden ? (
                  <Eye className="h-3.5 w-3.5 text-slate-500" />
                ) : (
                  <EyeOff className="h-3.5 w-3.5 text-slate-500" />
                )}
              </Button>
            )}

            {showRefresh && (
              <Button
                variant="ghost"
                size="icon"
                onClick={handleRefresh}
                disabled={refreshing}
                className="h-7 w-7 rounded-full"
                aria-label="Refresh balance"
              >
                <RefreshCw className={cn(
                  'h-3.5 w-3.5 text-slate-500',
                  refreshing && 'animate-spin'
                )} />
              </Button>
            )}
          </div>
        </div>

        {showAccountName && (
          <p className="text-xs text-slate-500 mt-1">
            {getAccountName()}
          </p>
        )}

        {showStatus && wallet && (
          <div className="flex items-center gap-1 mt-1">
            <div className={cn(
              'h-1.5 w-1.5 rounded-full',
              wallet?.status === 'ACTIVE' ? 'bg-emerald-400 animate-pulse' : 'bg-red-400'
            )} />
            <span className="text-xs font-medium capitalize text-slate-600">
              {wallet?.status?.toLowerCase()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

// Compact version for header/navbar
export function WalletBalanceCompact(props: Omit<WalletBalanceProps, 'variant'>) {
  return (
    <WalletBalance
      variant="minimal"
      size="sm"
      showIcon={false}
      showAccountName={false}
      showStatus={false}
      {...props}
    />
  );
}

// Card version for dashboards
export function WalletBalanceCard(props: Omit<WalletBalanceProps, 'variant'>) {
  return (
    <WalletBalance
      variant="card"
      size="lg"
      showIcon={true}
      showAccountName={true}
      showStatus={true}
      {...props}
    />
  );
}
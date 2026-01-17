// src/components/wallet/WalletCard.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wallet, walletService } from '@/lib/services/wallet.service';
import { Wallet as WalletIcon, Lock, CheckCircle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WalletCardProps {
  wallet: Wallet | null;
  className?: string;
}

export function WalletCard({ wallet, className }: WalletCardProps) {
  const isLocked = wallet?.status === 'SUSPENDED';
  
  return (
    <Card className={cn('border-l-4', className, {
      'border-l-green-500': !isLocked,
      'border-l-red-500': isLocked,
    })}>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">
          Wallet Balance
        </CardTitle>
        <div className={cn('p-2 rounded-full', {
          'bg-green-100 text-green-600': !isLocked,
          'bg-red-100 text-red-600': isLocked,
        })}>
          {isLocked ? (
            <Lock className="h-4 w-4" />
          ) : (
            <WalletIcon className="h-4 w-4" />
          )}
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-3xl font-bold mb-2">
          {wallet ? (
            walletService.formatAmount(wallet.balance)
          ) : (
            '₦0.00'
          )}
        </div>
        
        {wallet && (
          <div className="space-y-3 mt-4">
            {/* Status Badge */}
            <div className="flex items-center gap-2">
              {isLocked ? (
                <>
                  <AlertCircle className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-600">
                    Wallet Suspended
                  </span>
                </>
              ) : (
                <>
                  <CheckCircle className="h-4 w-4 text-green-500" />
                  <span className="text-sm font-medium text-green-600">
                    Active
                  </span>
                </>
              )}
            </div>

            {/* Lock Reason */}
            {isLocked && wallet.lockReason && (
              <div className="text-sm text-muted-foreground bg-red-50 p-3 rounded">
                <p className="font-medium mb-1">Reason:</p>
                <p>{wallet.lockReason}</p>
                {wallet.lockedAt && (
                  <p className="text-xs mt-2">
                    Locked on: {new Date(wallet.lockedAt).toLocaleDateString()}
                  </p>
                )}
              </div>
            )}

            {/* Limits */}
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <p className="text-muted-foreground">Daily Limit</p>
                <p className="font-medium">
                  {walletService.formatAmount(wallet.dailyLimit)}
                </p>
              </div>
              <div>
                <p className="text-muted-foreground">Per Transaction</p>
                <p className="font-medium">
                  {walletService.formatAmount(wallet.maxTransaction)}
                </p>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
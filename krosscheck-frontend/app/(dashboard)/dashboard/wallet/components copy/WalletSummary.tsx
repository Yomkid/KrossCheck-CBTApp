// src/components/wallet/WalletSummary.tsx
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Wallet } from '@/lib/services/wallet.service';
import { walletService } from '@/lib/services/wallet.service';
import { TrendingUp, TrendingDown, Clock, AlertCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

interface WalletSummaryProps {
  wallet: Wallet | null;
}

export function WalletSummary({ wallet }: WalletSummaryProps) {
  const [todayDebit, setTodayDebit] = useState(0);
  const [failedCount, setFailedCount] = useState(0);

  useEffect(() => {
    const fetchStats = async () => {
      if (!wallet) return;
      
      try {
        const [debitResponse, failedTransactions] = await Promise.all([
          walletService.getTodayDebit(),
          walletService.getFailedTransactions(24), // Last 24 hours
        ]);
        
        setTodayDebit(debitResponse.amount);
        setFailedCount(failedTransactions.length);
      } catch (error) {
        console.error('Failed to fetch wallet stats:', error);
      }
    };

    fetchStats();
    const interval = setInterval(fetchStats, 30000); // Refresh every 30 seconds
    
    return () => clearInterval(interval);
  }, [wallet]);

  if (!wallet) return null;

  const stats = [
    {
      title: "Today's Spending",
      value: walletService.formatAmount(todayDebit),
      icon: TrendingDown,
      color: 'text-red-600',
      bgColor: 'bg-red-50',
      description: 'Total debit today',
    },
    {
      title: "Available Limit",
      value: walletService.formatAmount(wallet.dailyLimit - todayDebit),
      icon: TrendingUp,
      color: 'text-green-600',
      bgColor: 'bg-green-50',
      description: 'Remaining daily limit',
    },
    {
      title: "Max per Transaction",
      value: walletService.formatAmount(wallet.maxTransaction),
      icon: Clock,
      color: 'text-blue-600',
      bgColor: 'bg-blue-50',
      description: 'Single transaction limit',
    },
    {
      title: "Failed Transactions",
      value: failedCount.toString(),
      icon: AlertCircle,
      color: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      description: 'Last 24 hours',
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, index) => (
        <Card key={index}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              {stat.title}
            </CardTitle>
            <div className={`p-2 rounded-full ${stat.bgColor}`}>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {stat.description}
            </p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
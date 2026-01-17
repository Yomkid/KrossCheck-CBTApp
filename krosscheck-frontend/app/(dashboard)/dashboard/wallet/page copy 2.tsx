// src/app/(dashboard)/wallet/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WalletCard } from './components/WalletCard';
import { WalletSummary } from './components/WalletSummary';
import { TransactionList } from './components/TransactionList';
import { FundWalletModal } from './components/FundWalletModal';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { walletService } from '@/lib/services/wallet.service';
import { Wallet, WalletTransaction } from '@/lib/services/wallet.service';
import { 
  Wallet as WalletIcon, 
  ArrowUpDown, 
  History, 
  PlusCircle,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [showFundModal, setShowFundModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const [walletData, recentTransactions] = await Promise.all([
        walletService.getMyWallet(),
        walletService.getRecentTransactions(10), // Last 10 transactions
      ]);
      
      setWallet(walletData);
      setTransactions(recentTransactions);
    } catch (error) {
      console.error('Failed to fetch wallet data:', error);
      toast.error('Failed to load wallet data');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, []);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchWalletData();
  };

  const handleFundSuccess = () => {
    setShowFundModal(false);
    fetchWalletData();
    toast.success('Wallet funded successfully!');
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-48 bg-gray-200 rounded"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">My Wallet</h1>
          <p className="text-muted-foreground mt-2">
            Manage your funds and view transaction history
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </Button>
          
          <Button onClick={() => setShowFundModal(true)}>
            <PlusCircle className="h-4 w-4 mr-2" />
            Fund Wallet
          </Button>
        </div>
      </div>

      {/* Wallet Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <WalletCard wallet={wallet} />
        <WalletSummary wallet={wallet} />
      </div>

      {/* Quick Actions */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ArrowUpDown className="h-5 w-5" />
            Quick Actions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => setShowFundModal(true)}
            >
              <PlusCircle className="h-6 w-6" />
              <span>Fund Wallet</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => router.push('/wallet/transactions')}
            >
              <History className="h-6 w-6" />
              <span>View All</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => router.push('/pin-purchase')}
            >
              <WalletIcon className="h-6 w-6" />
              <span>Buy PIN</span>
            </Button>
            
            <Button 
              variant="outline" 
              className="h-auto py-4 flex flex-col items-center gap-2"
              onClick={() => router.push('/exam-payment')}
            >
              <ArrowUpDown className="h-6 w-6" />
              <span>Pay Exam</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Recent Transactions */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <History className="h-5 w-5" />
            Recent Transactions
          </CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => router.push('/wallet/history')}
          >
            View All
          </Button>
        </CardHeader>
        <CardContent>
          <TransactionList 
            transactions={transactions} 
            showViewAll={false}
            onTransactionClick={(tx) => router.push(`/wallet/transactions/${tx.id}`)}
          />
          
          {transactions.length === 0 && (
            <div className="text-center py-12">
              <History className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium mb-2">No transactions yet</h3>
              <p className="text-muted-foreground mb-4">
                Your transaction history will appear here
              </p>
              <Button onClick={() => setShowFundModal(true)}>
                Make your first transaction
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fund Wallet Modal */}
      {showFundModal && wallet && (
        <FundWalletModal
          wallet={wallet}
          onClose={() => setShowFundModal(false)}
          onSuccess={handleFundSuccess}
        />
      )}
    </div>
  );
}
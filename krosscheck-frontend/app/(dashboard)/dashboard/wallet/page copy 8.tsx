// src/app/(dashboard)/wallet/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WalletCard } from './components/WalletCard';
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
  RefreshCw,
  Send,
  TrendingUp,
  TrendingDown,
  Receipt,
  ChevronDown,
  DollarSign,
  Shield,
  Zap,
  Eye,
  EyeOff,
  ArrowUpRight,
  ArrowDownLeft,
  Clock,
  MoreVertical,
  Settings,
  CreditCard,
  ShoppingBag,
  Bell,
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

type TransactionFilter = 'today' | 'week' | 'month' | 'all';

export default function WalletPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<WalletTransaction[]>([]);
  const [transactionFilter, setTransactionFilter] = useState<TransactionFilter>('all');
  const [showFundModal, setShowFundModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todayDebit, setTodayDebit] = useState(0);
  const [showBalance, setShowBalance] = useState(true);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const [walletData, recentTransactions, debitData] = await Promise.all([
        walletService.getMyWallet(),
        walletService.getTransactions(50),
        walletService.getTodayDebit(),
      ]);

      setWallet(walletData);
      setTransactions(recentTransactions);
      setFilteredTransactions(recentTransactions);
      setTodayDebit(debitData.amount);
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

  useEffect(() => {
    filterTransactions(transactionFilter);
  }, [transactionFilter, transactions]);

  const filterTransactions = (filter: TransactionFilter) => {
    const now = new Date();
    let filtered = [...transactions];

    switch (filter) {
      case 'today':
        filtered = transactions.filter(tx => {
          const txDate = new Date(tx.createdAt);
          return txDate.toDateString() === now.toDateString();
        });
        break;
      case 'week':
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        filtered = transactions.filter(tx => new Date(tx.createdAt) >= weekAgo);
        break;
      case 'month':
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        filtered = transactions.filter(tx => new Date(tx.createdAt) >= monthAgo);
        break;
      default:
        filtered = transactions;
    }

    setFilteredTransactions(filtered);
  };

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
      <div className="min-h-screen bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800">
        <div className="container mx-auto px-4 py-6 max-w-md">
          <div className="animate-pulse space-y-6">
            <div className="h-10 bg-white/20 rounded-2xl w-48"></div>
            <div className="h-64 bg-white/20 rounded-3xl"></div>
            <div className="grid grid-cols-4 gap-3">
              <div className="h-20 bg-white/20 rounded-2xl"></div>
              <div className="h-20 bg-white/20 rounded-2xl"></div>
              <div className="h-20 bg-white/20 rounded-2xl"></div>
              <div className="h-20 bg-white/20 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const balanceAmount = wallet?.balance || 0;
  const formattedBalance = new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 2
  }).format(balanceAmount);

  const totalReceived = transactions
    .filter(tx => tx.type === 'CREDIT')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalSpent = transactions
    .filter(tx => tx.type === 'DEBIT')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const totalCommission = transactions
    .filter(tx => tx.category === 'COMMISSION')
    .reduce((sum, tx) => sum + tx.amount, 0);

  const remainingDailyLimit = (wallet?.dailyLimit || 0) - todayDebit;

  const filterLabels = {
    today: 'Today',
    week: 'This Week',
    month: 'This Month',
    all: 'All Time'
  };

  const accountHolderName = user?.firstName && user?.lastName
    ? `${user.firstName} ${user.lastName}`
    : user?.email?.split('@')[0] || 'Account Holder';

  const getTodayTransactions = () => {
    const today = new Date();
    return transactions.filter(tx => {
      const txDate = new Date(tx.createdAt);
      return txDate.toDateString() === today.toDateString();
    });
  };

  const todayTransactions = getTodayTransactions();

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-blue-100/30 to-indigo-50 lg:bg-gradient-to-br lg:from-blue-50 lg:via-blue-100/30 lg:to-indigo-50">
      <div className="container mx-auto px-0 sm:px-6 lg:px-8 py-0 sm:py-6 max-w-7xl">
        
        {/* Main Card Container - No margin on mobile */}
        <div className="bg-white rounded-none sm:rounded-[36px] shadow-none sm:shadow-2xl overflow-hidden min-h-screen sm:min-h-0">
          
          {/* Header Section with Balance - Blue Background */}
          <div className="bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 px-5 sm:px-8 lg:px-10 pt-6 sm:pt-8 pb-8 sm:pb-12 relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-indigo-400/10 rounded-full blur-2xl"></div>
            
            {/* Top Bar */}
            <div className="flex items-center justify-between mb-8 sm:mb-12 relative z-10">
              <div className="flex items-center gap-3">
                <div className="flex items-center justify-center w-10 h-10 sm:w-12 sm:h-12 rounded-xl sm:rounded-2xl bg-white/20 backdrop-blur-sm shadow-lg">
                  <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" fill="currentColor" />
                </div>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-white">
                    Peak<span className="text-blue-200">Pay</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-white/70">
                    Your Digital Wallet
                  </p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <button 
                  onClick={handleRefresh}
                  disabled={refreshing}
                  className="p-2 sm:p-2.5 hover:bg-white/10 rounded-full transition-colors disabled:opacity-50"
                >
                  <RefreshCw className={cn('h-5 w-5 text-white', refreshing && 'animate-spin')} />
                </button>
                <button 
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/20 flex items-center justify-center overflow-hidden border-2 border-white/30"
                >
                  <span className="text-white text-sm font-semibold">
                    {accountHolderName.charAt(0).toUpperCase()}
                  </span>
                </button>
              </div>
            </div>

            {/* Balance */}
            <div className="relative z-10 max-w-4xl">
              <div className="flex items-center gap-3 mb-2">
                <p className="text-white/80 text-sm sm:text-base font-medium">
                  Available Balance
                </p>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="text-white/80 hover:text-white transition-colors"
                >
                  {showBalance ? (
                    <Eye className="h-4 w-4 sm:h-5 sm:w-5" />
                  ) : (
                    <EyeOff className="h-4 w-4 sm:h-5 sm:w-5" />
                  )}
                </button>
              </div>
              <h2 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6">
                {showBalance ? formattedBalance : '₦••••••'}
              </h2>

              {/* Inline Stats - Income, Expenses, Rewards */}
              <div className="flex items-center gap-6 mb-8">
                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                    <p className="text-white/70 text-xs font-medium">Income</p>
                  </div>
                  <p className="text-white text-lg sm:text-xl font-bold">
                    {new Intl.NumberFormat('en-NG', {
                      style: 'currency',
                      currency: 'NGN',
                      minimumFractionDigits: 0,
                      notation: 'compact',
                    }).format(totalReceived)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-2 h-2 rounded-full bg-red-400"></div>
                    <p className="text-white/70 text-xs font-medium">Expenses</p>
                  </div>
                  <p className="text-white text-lg sm:text-xl font-bold">
                    {new Intl.NumberFormat('en-NG', {
                      style: 'currency',
                      currency: 'NGN',
                      minimumFractionDigits: 0,
                      notation: 'compact',
                    }).format(totalSpent)}
                  </p>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 mb-1">
                    <div className="w-2 h-2 rounded-full bg-purple-400"></div>
                    <p className="text-white/70 text-xs font-medium">Rewards</p>
                  </div>
                  <p className="text-white text-lg sm:text-xl font-bold">
                    {new Intl.NumberFormat('en-NG', {
                      style: 'currency',
                      currency: 'NGN',
                      minimumFractionDigits: 0,
                      notation: 'compact',
                    }).format(totalCommission)}
                  </p>
                </div>
              </div>

              {/* Suspended Warning */}
              {wallet?.status === 'SUSPENDED' && wallet.lockReason && (
                <div className="mb-6 p-4 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-2xl">
                  <p className="text-red-200 text-sm font-medium mb-1">⚠️ Wallet Suspended</p>
                  <p className="text-red-100 text-sm">{wallet.lockReason}</p>
                </div>
              )}

              {/* Quick Action Buttons - 4 buttons in 2x2 grid on mobile, 4 columns on desktop */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                <button
                  onClick={() => setShowFundModal(true)}
                  disabled={wallet?.status === 'SUSPENDED'}
                  className="bg-white text-blue-700 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-4 sm:px-5 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg hover:shadow-xl transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5" />
                  Add Money
                </button>
                <button
                  onClick={() => router.push('/wallet/transactions')}
                  className="bg-white/20 backdrop-blur-sm text-white border border-white/30 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-4 sm:px-5 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-white/30 transition-all active:scale-95"
                >
                  <History className="h-4 w-4 sm:h-5 sm:w-5" />
                  History
                </button>
                <button
                  onClick={() => router.push('/pin-purchase')}
                  disabled={wallet?.status === 'SUSPENDED'}
                  className="bg-white/20 backdrop-blur-sm text-white border border-white/30 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-4 sm:px-5 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-white/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Receipt className="h-4 w-4 sm:h-5 sm:w-5" />
                  Services
                </button>
                <button
                  onClick={() => router.push('/exam-payment')}
                  disabled={wallet?.status === 'SUSPENDED'}
                  className="bg-white/20 backdrop-blur-sm text-white border border-white/30 rounded-xl sm:rounded-2xl py-3.5 sm:py-4 px-4 sm:px-5 font-semibold text-sm sm:text-base flex items-center justify-center gap-2 hover:bg-white/30 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Receipt className="h-4 w-4 sm:h-5 sm:w-5" />
                  Pay Exam
                </button>
              </div>
            </div>
          </div>

          {/* White Content Section - No rounded top on mobile */}
          <div className="bg-white rounded relative z-20 pb-24 sm:pb-8">
            <div className="px-5 sm:px-8 lg:px-10 pt-6 sm:pt-8">
              
              {/* Account Limits - Compact - Desktop only, hidden on mobile */}
              <div className="hidden sm:grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 mb-6 sm:mb-8">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-blue-200/50">
                  <div className="flex items-center gap-2 mb-2">
                    <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
                    <p className="text-blue-600 text-xs sm:text-sm font-semibold">Daily Limit</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-blue-900 truncate">
                    {walletService.formatAmount(remainingDailyLimit)}
                  </p>
                  <p className="text-blue-500 text-xs sm:text-sm mt-1">
                    of {walletService.formatAmount(wallet?.dailyLimit || 0)}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/50 rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-indigo-200/50">
                  <div className="flex items-center gap-2 mb-2">
                    <CreditCard className="h-4 w-4 sm:h-5 sm:w-5 text-indigo-600" />
                    <p className="text-indigo-600 text-xs sm:text-sm font-semibold">Max Balance</p>
                  </div>
                  <p className="text-xl sm:text-2xl font-bold text-indigo-900 truncate">
                    {walletService.formatAmount(wallet?.maxBalance || 0)}
                  </p>
                  <p className="text-indigo-500 text-xs sm:text-sm mt-1">
                    Account limit
                  </p>
                </div>
              </div>

              {/* Transactions Section */}
              <div>
                {/* Section Header */}
                <div className="flex items-center justify-between mb-4 sm:mb-5">
                  <div>
                    <h3 className="text-lg sm:text-xl font-bold text-slate-900">
                      Recent Transactions
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}
                    </p>
                  </div>

                  <button
                    onClick={() => router.push('/wallet/transactions')}
                    className="text-blue-600 font-semibold text-sm hover:text-blue-700 transition-colors sm:hidden"
                  >
                    See all
                  </button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="outline"
                        size="sm"
                        className="hidden sm:flex text-sm h-10 border-slate-300 rounded-xl font-semibold"
                      >
                        {filterLabels[transactionFilter]}
                        <ChevronDown className="ml-2 h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-40">
                      <DropdownMenuItem onClick={() => setTransactionFilter('today')}>
                        Today
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setTransactionFilter('week')}>
                        This Week
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setTransactionFilter('month')}>
                        This Month
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setTransactionFilter('all')}>
                        All Time
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>

                {/* Transaction List - Clean Design */}
                <div className="space-y-0">
                  {filteredTransactions.length > 0 ? (
                    <TransactionList
                      transactions={filteredTransactions.slice(0, 10)}
                      showViewAll={false}
                      onTransactionClick={(tx) => router.push(`/wallet/transactions/${tx.id}`)}
                    />
                  ) : (
                    <div className="text-center py-12 sm:py-16">
                      <div className="bg-slate-100 rounded-full p-5 sm:p-6 w-fit mx-auto mb-4">
                        <History className="h-8 w-8 sm:h-10 sm:w-10 text-slate-400" />
                      </div>
                      <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-2">
                        No transactions yet
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-500 mb-6 max-w-sm mx-auto px-4">
                        {transactionFilter === 'all'
                          ? 'Start using your wallet to see transactions here'
                          : `No transactions for ${filterLabels[transactionFilter].toLowerCase()}`
                        }
                      </p>
                      {transactionFilter === 'all' && (
                        <Button
                          onClick={() => setShowFundModal(true)}
                          disabled={wallet?.status === 'SUSPENDED'}
                          className="bg-blue-600 text-white hover:bg-blue-700 rounded-2xl px-6 sm:px-8 py-5 sm:py-6 text-sm sm:text-base font-semibold active:scale-95 transition-all"
                        >
                          <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5 mr-2" />
                          Fund Your Wallet
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>

        </div>

        {/* Bottom Navigation - Mobile Only */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 z-50">
          <div className="flex items-center justify-around">
            <button className="flex flex-col items-center gap-1 text-blue-600">
              <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center">
                <WalletIcon className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold">Home</span>
            </button>
            <button 
              onClick={() => router.push('/wallet/transactions')}
              className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <History className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">History</span>
            </button>
            <button
              onClick={() => setShowFundModal(true)}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center gap-1 -mt-8 disabled:opacity-50"
            >
              <div className="w-14 h-14 rounded-full bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-lg hover:scale-105 transition-transform active:scale-95">
                <PlusCircle className="h-7 w-7 text-white" />
              </div>
            </button>
            <button
              onClick={() => router.push('/pin-purchase')}
              className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <Receipt className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Services</span>
            </button>
            <button
              onClick={() => router.push('/settings')}
              className="flex flex-col items-center gap-1 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <Settings className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Profile</span>
            </button>
          </div>
        </div>

      </div>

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
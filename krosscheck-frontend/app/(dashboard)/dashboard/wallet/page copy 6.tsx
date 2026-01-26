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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
        <div className="container mx-auto px-4 py-4 sm:py-6 max-w-7xl">
          <div className="animate-pulse space-y-4 sm:space-y-6">
            <div className="h-8 sm:h-10 bg-slate-200 rounded-lg w-32 sm:w-48"></div>
            <div className="h-48 sm:h-56 bg-slate-200 rounded-2xl sm:rounded-3xl"></div>
            <div className="grid grid-cols-3 gap-2 sm:gap-4">
              <div className="h-20 sm:h-28 bg-slate-200 rounded-xl"></div>
              <div className="h-20 sm:h-28 bg-slate-200 rounded-xl"></div>
              <div className="h-20 sm:h-28 bg-slate-200 rounded-xl"></div>
            </div>
            <div className="h-64 sm:h-96 bg-slate-200 rounded-2xl"></div>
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

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-slate-50">
      <div className="container mx-auto px-4 py-4 sm:py-6 max-w-7xl">

        {/* Header - Mobile Optimized */}
        <div className="flex items-center justify-between mb-4 sm:mb-6">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-600 to-blue-700 shadow-lg shadow-blue-600/20">
              <Zap className="h-5 w-5 sm:h-6 sm:w-6 text-white" fill="currentColor" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold text-slate-900">
                Peak<span className="text-blue-600">Pay</span>
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 hidden sm:block">
                Your Digital Wallet
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1 sm:gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="h-9 w-9 sm:h-10 sm:w-10 p-0 text-slate-600 hover:text-slate-900 hover:bg-white/80"
            >
              <RefreshCw className={cn('h-4 w-4 sm:h-5 sm:w-5', refreshing && 'animate-spin')} />
            </Button>
            {/* <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/settings/wallet')}
              className="h-9 w-9 sm:h-10 sm:w-10 p-0 text-slate-600 hover:text-slate-900 hover:bg-white/80"
            >
              <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button> */}
          </div>
        </div>

        {/* Balance Card - Modern Banking Design */}
        <div className="mb-4 sm:mb-6">
          <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 p-5 sm:p-6 md:p-8 shadow-2xl shadow-slate-900/20">
            {/* Animated Background */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute -right-10 sm:-right-20 -top-10 sm:-top-20 h-40 sm:h-80 w-40 sm:w-80 rounded-full bg-blue-400 blur-3xl animate-pulse"></div>
              <div className="absolute -left-10 sm:-left-20 -bottom-10 sm:-bottom-20 h-40 sm:h-80 w-40 sm:w-80 rounded-full bg-purple-400 blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
            </div>

            <div className="relative z-10">
              {/* Account Holder Info - Top */}
              <div className="flex items-start justify-between mb-6 sm:mb-8">
                <div>
                  <p className="text-slate-400 text-xs sm:text-sm mb-1">Account Holder</p>
                  <p className="text-white font-semibold text-sm sm:text-base truncate max-w-[150px] sm:max-w-[200px]">
                    {accountHolderName}
                  </p>
                </div>

                {/* Status Badge */}
                <div className="flex items-center gap-2 bg-white/10 backdrop-blur-sm rounded-full px-2.5 sm:px-3 py-1 sm:py-1.5 border border-white/20">
                  {wallet?.status === 'ACTIVE' ? (
                    <>
                      <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-emerald-400 animate-pulse"></div>
                      <span className="text-emerald-400 text-xs sm:text-sm font-medium">Active</span>
                    </>
                  ) : (
                    <>
                      <div className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-red-400"></div>
                      <span className="text-red-400 text-xs sm:text-sm font-medium">Suspended</span>
                    </>
                  )}
                </div>
              </div>

              {/* Balance - Center Focus */}
              <div className="mb-6 sm:mb-8">
                <div className="flex items-center gap-2 sm:gap-3 mb-2">
                  <p className="text-slate-400 text-xs sm:text-sm font-medium tracking-wide uppercase">
                    Available Balance
                  </p>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {showBalance ? (
                      <Eye className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    ) : (
                      <EyeOff className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                    )}
                  </button>
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-white tracking-tight">
                  {showBalance ? formattedBalance : '₦••••••'}
                </h2>
              </div>

              {/* Suspended Warning */}
              {wallet?.status === 'SUSPENDED' && wallet.lockReason && (
                <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-xl sm:rounded-2xl">
                  <p className="text-red-200 text-xs sm:text-sm font-medium mb-1">⚠️ Wallet Suspended</p>
                  <p className="text-red-100 text-xs sm:text-sm">{wallet.lockReason}</p>
                </div>
              )}

              {/* Action Buttons - Primary Actions */}
              <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                <Button
                  onClick={() => setShowFundModal(true)}
                  disabled={wallet?.status === 'SUSPENDED'}
                  className="bg-white text-slate-900 hover:bg-slate-100 rounded-xl sm:rounded-2xl h-11 sm:h-14 font-semibold shadow-lg text-sm sm:text-base disabled:opacity-50 disabled:cursor-not-allowed transition-all active:scale-95"
                >
                  <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2" />
                  Add Money
                </Button>
                <Button
                  onClick={() => router.push('/wallet/transactions')}
                  variant="outline"
                  className="bg-white/10 text-white border-white/20 hover:bg-white/20 rounded-xl sm:rounded-2xl h-11 sm:h-14 font-semibold backdrop-blur-sm text-sm sm:text-base transition-all active:scale-95"
                >
                  <History className="h-4 w-4 sm:h-5 sm:w-5 mr-1.5 sm:mr-2" />
                  History
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid - Banking Style */}
        <div className="grid grid-cols-3 gap-2 sm:gap-3 md:gap-4 mb-4 sm:mb-6">
          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 shadow-sm border border-slate-200/50 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="bg-emerald-50 rounded-lg sm:rounded-xl p-1.5 sm:p-2">
                <ArrowDownLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 text-emerald-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] sm:text-xs md:text-sm mb-0.5 sm:mb-1 font-medium">
              Income
            </p>
            <p className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-slate-900 truncate">
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN',
                minimumFractionDigits: 0,
                notation: 'compact',
              }).format(totalReceived)}
            </p>
          </div>

          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 shadow-sm border border-slate-200/50 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="bg-red-50 rounded-lg sm:rounded-xl p-1.5 sm:p-2">
                <ArrowUpRight className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 text-red-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] sm:text-xs md:text-sm mb-0.5 sm:mb-1 font-medium">
              Expenses
            </p>
            <p className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-slate-900 truncate">
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN',
                minimumFractionDigits: 0,
                notation: 'compact',
              }).format(totalSpent)}
            </p>
          </div>

          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 md:p-5 shadow-sm border border-slate-200/50 hover:shadow-md transition-all">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="bg-purple-50 rounded-lg sm:rounded-xl p-1.5 sm:p-2">
                <DollarSign className="h-3.5 w-3.5 sm:h-4 sm:w-4 md:h-5 md:w-5 text-purple-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] sm:text-xs md:text-sm mb-0.5 sm:mb-1 font-medium">
              Rewards
            </p>
            <p className="text-sm sm:text-base md:text-xl lg:text-2xl font-bold text-slate-900 truncate">
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN',
                minimumFractionDigits: 0,
                notation: 'compact',
              }).format(totalCommission)}
            </p>
          </div>
        </div>

        {/* Quick Services - Mobile Friendly */}
        <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-5 md:p-6 shadow-sm border border-slate-200/50 mb-4 sm:mb-6">
          <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-3 sm:mb-4 flex items-center gap-2">
            <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-blue-600" />
            Quick Actions
          </h3>
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            {/* Fund Wallet */}
            <button
              onClick={() => setShowFundModal(true)}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center gap-1.5 sm:gap-2 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-blue-50 to-blue-100/50 hover:from-blue-100 hover:to-blue-200/50 border border-blue-200/50 transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="bg-blue-600 rounded-full p-2 sm:p-2.5 shadow-sm">
                <PlusCircle className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              <span className="text-[10px] sm:text-xs font-semibold text-blue-900 text-center leading-tight">
                Add Money
              </span>
            </button>

            {/* JAMB */}
            <button
              onClick={() => router.push('/pin-purchase?type=jamb')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center gap-1.5 sm:gap-2 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/50 hover:from-emerald-100 hover:to-emerald-200/50 border border-emerald-200/50 transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="bg-emerald-600 rounded-full p-2 sm:p-2.5 shadow-sm">
                <span className="text-sm sm:text-base font-bold text-white">J</span>
              </div>
              <span className="text-[10px] sm:text-xs font-semibold text-emerald-900 text-center leading-tight">
                JAMB
              </span>
            </button>

            {/* WAEC */}
            <button
              onClick={() => router.push('/pin-purchase?type=waec')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center gap-1.5 sm:gap-2 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-orange-50 to-orange-100/50 hover:from-orange-100 hover:to-orange-200/50 border border-orange-200/50 transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="bg-orange-600 rounded-full p-2 sm:p-2.5 shadow-sm">
                <span className="text-sm sm:text-base font-bold text-white">W</span>
              </div>
              <span className="text-[10px] sm:text-xs font-semibold text-orange-900 text-center leading-tight">
                WAEC
              </span>
            </button>

            {/* Exams */}
            <button
              onClick={() => router.push('/exam-payment')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center gap-1.5 sm:gap-2 p-2.5 sm:p-4 rounded-xl sm:rounded-2xl bg-gradient-to-br from-purple-50 to-purple-100/50 hover:from-purple-100 hover:to-purple-200/50 border border-purple-200/50 transition-all active:scale-95 disabled:opacity-50"
            >
              <div className="bg-purple-600 rounded-full p-2 sm:p-2.5 shadow-sm">
                <Receipt className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              <span className="text-[10px] sm:text-xs font-semibold text-purple-900 text-center leading-tight">
                Exams
              </span>
            </button>
          </div>
        </div>

        {/* Account Limits - Compact */}
        <div className="grid grid-cols-2 gap-2 sm:gap-3 mb-4 sm:mb-6">
          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm border border-slate-200/50">
            <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
              <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-emerald-600" />
              <p className="text-slate-500 text-[10px] sm:text-xs font-medium">Daily Limit</p>
            </div>
            <p className="text-sm sm:text-base md:text-lg font-bold text-slate-900 truncate">
              {walletService.formatAmount(remainingDailyLimit)}
            </p>
            <p className="text-slate-400 text-[9px] sm:text-[10px] mt-0.5">
              of {walletService.formatAmount(wallet?.dailyLimit || 0)}
            </p>
          </div>

          <div className="bg-white rounded-xl sm:rounded-2xl p-3 sm:p-4 shadow-sm border border-slate-200/50">
            <div className="flex items-center gap-2 mb-1.5 sm:mb-2">
              <CreditCard className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-600" />
              <p className="text-slate-500 text-[10px] sm:text-xs font-medium">Max Balance</p>
            </div>
            <p className="text-sm sm:text-base md:text-lg font-bold text-slate-900 truncate">
              {walletService.formatAmount(wallet?.maxBalance || 0)}
            </p>
            <p className="text-slate-400 text-[9px] sm:text-[10px] mt-0.5">
              Account limit
            </p>
          </div>
        </div>

        {/* Transactions - Modern List */}
        <div className="bg-white rounded-2xl sm:rounded-3xl shadow-sm border border-slate-200/50 overflow-hidden">
          <div className="p-4 sm:p-5 md:p-6 border-b border-slate-200/50">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Clock className="h-4 w-4 sm:h-5 sm:w-5 text-slate-400" />
                  Recent Activity
                </h3>
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}
                </p>
              </div>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs sm:text-sm h-8 sm:h-9 border-slate-200"
                  >
                    <span className="hidden sm:inline">{filterLabels[transactionFilter]}</span>
                    <span className="sm:hidden">{filterLabels[transactionFilter].split(' ')[0]}</span>
                    <ChevronDown className="ml-1 sm:ml-2 h-3 w-3 sm:h-4 sm:w-4" />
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
          </div>

          <div className="p-4 sm:p-5 md:p-6">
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
                    className="bg-blue-600 text-white hover:bg-blue-700 active:scale-95 transition-all"
                  >
                    <PlusCircle className="h-4 w-4 mr-2" />
                    Fund Your Wallet
                  </Button>
                )}
              </div>
            )}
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
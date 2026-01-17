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
  ChevronDown
} from 'lucide-react';
import { toast } from 'sonner';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type TransactionFilter = 'today' | 'week' | 'month' | 'all';

export default function WalletPage() {
  const router = useRouter();
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [filteredTransactions, setFilteredTransactions] = useState<WalletTransaction[]>([]);
  const [transactionFilter, setTransactionFilter] = useState<TransactionFilter>('all');
  const [showFundModal, setShowFundModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [todayDebit, setTodayDebit] = useState(0);

  const fetchWalletData = async () => {
    try {
      setLoading(true);
      const [walletData, recentTransactions, debitData] = await Promise.all([
        walletService.getMyWallet(),
        walletService.getTransactions(50), // Get more for filtering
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

  // Filter transactions when filter changes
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
      <div className="min-h-screen bg-slate-50">
        <div className="container mx-auto px-4 py-6 md:py-8 max-w-7xl">
          <div className="animate-pulse space-y-6">
            <div className="h-10 bg-slate-200 rounded-lg w-48"></div>
            <div className="h-56 bg-slate-200 rounded-2xl"></div>
            <div className="grid grid-cols-3 gap-3">
              <div className="h-24 bg-slate-200 rounded-xl"></div>
              <div className="h-24 bg-slate-200 rounded-xl"></div>
              <div className="h-24 bg-slate-200 rounded-xl"></div>
            </div>
            <div className="h-96 bg-slate-200 rounded-2xl"></div>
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

  const filterLabels = {
    today: 'Today',
    week: 'This Week',
    month: 'This Month',
    all: 'All Time'
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="container mx-auto px-4 py-6 md:py-8 max-w-7xl">
        
        {/* Header Section */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-2">
            <div>
              <h1 className="text-2xl md:text-3xl font-semibold text-slate-900 tracking-tight">
                PeakPay Wallet
              </h1>
              <p className="text-slate-500 mt-1 text-sm md:text-base">
                Manage your funds and transactions
              </p>
            </div>
            
            <Button
              variant="ghost"
              size="sm"
              onClick={handleRefresh}
              disabled={refreshing}
              className="text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Balance Card - Hero Section */}
        <div className="mb-6">
          <div className="relative overflow-hidden rounded-3xl bg-slate-900 p-6 md:p-8 shadow-xl">
            {/* Subtle background pattern */}
            <div className="absolute inset-0 opacity-5">
              <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-white blur-3xl"></div>
              <div className="absolute -left-20 -bottom-20 h-80 w-80 rounded-full bg-white blur-3xl"></div>
            </div>
            
            <div className="relative z-10">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-slate-400 text-xs md:text-sm font-medium mb-2 tracking-wide uppercase">
                    Available Balance
                  </p>
                  <h2 className="text-3xl md:text-5xl font-bold text-white tracking-tight">
                    {formattedBalance}
                  </h2>
                  
                  {/* Wallet Status Indicator */}
                  <div className="mt-3 flex items-center gap-2">
                    {wallet?.status === 'ACTIVE' ? (
                      <>
                        <div className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></div>
                        <span className="text-emerald-400 text-xs md:text-sm font-medium">Active</span>
                      </>
                    ) : (
                      <>
                        <div className="h-2 w-2 rounded-full bg-red-400"></div>
                        <span className="text-red-400 text-xs md:text-sm font-medium">Suspended</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-3 border border-white/10">
                  <WalletIcon className="h-5 w-5 md:h-6 md:w-6 text-white" />
                </div>
              </div>

              {/* Suspended Warning */}
              {wallet?.status === 'SUSPENDED' && wallet.lockReason && (
                <div className="mb-6 p-4 bg-red-500/20 backdrop-blur-sm border border-red-400/30 rounded-xl">
                  <p className="text-red-200 text-sm font-medium mb-1">⚠️ Wallet Suspended</p>
                  <p className="text-red-100 text-xs">{wallet.lockReason}</p>
                  {wallet.lockedAt && (
                    <p className="text-red-200/70 text-xs mt-1">
                      Since: {new Date(wallet.lockedAt).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <Button
                  onClick={() => setShowFundModal(true)}
                  disabled={wallet?.status === 'SUSPENDED'}
                  className="bg-white text-slate-900 hover:bg-slate-100 rounded-xl h-12 md:h-14 font-medium shadow-lg text-sm md:text-base disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <PlusCircle className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  Add Money
                </Button>
                <Button
                  onClick={() => router.push('/wallet/transactions')}
                  variant="outline"
                  className="bg-white/5 text-white border-white/20 hover:bg-white/10 rounded-xl h-12 md:h-14 font-medium backdrop-blur-sm text-sm md:text-base"
                >
                  <History className="h-4 w-4 md:h-5 md:w-5 mr-2" />
                  History
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Compact Stats Grid - 3 in a row even on mobile */}
        <div className="grid grid-cols-3 gap-2 md:gap-4 mb-6">
          {/* Total Received */}
          <div className="bg-white rounded-xl md:rounded-2xl p-3 md:p-4 border border-slate-200">
            <div className="flex items-center justify-center md:justify-start mb-2 md:mb-3">
              <div className="bg-emerald-50 rounded-lg p-1.5 md:p-2">
                <TrendingUp className="h-3 w-3 md:h-4 md:w-4 text-emerald-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] md:text-xs mb-1 text-center md:text-left">Received</p>
            <p className="text-sm md:text-xl font-semibold text-slate-900 text-center md:text-left truncate">
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN',
                minimumFractionDigits: 0,
                notation: 'compact'
              }).format(totalReceived)}
            </p>
          </div>

          {/* Total Spent */}
          <div className="bg-white rounded-xl md:rounded-2xl p-3 md:p-4 border border-slate-200">
            <div className="flex items-center justify-center md:justify-start mb-2 md:mb-3">
              <div className="bg-red-50 rounded-lg p-1.5 md:p-2">
                <TrendingDown className="h-3 w-3 md:h-4 md:w-4 text-red-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] md:text-xs mb-1 text-center md:text-left">Spent</p>
            <p className="text-sm md:text-xl font-semibold text-slate-900 text-center md:text-left truncate">
              {new Intl.NumberFormat('en-NG', {
                style: 'currency',
                currency: 'NGN',
                minimumFractionDigits: 0,
                notation: 'compact'
              }).format(totalSpent)}
            </p>
          </div>

          {/* Transaction Count */}
          <div className="bg-white rounded-xl md:rounded-2xl p-3 md:p-4 border border-slate-200">
            <div className="flex items-center justify-center md:justify-start mb-2 md:mb-3">
              <div className="bg-blue-50 rounded-lg p-1.5 md:p-2">
                <Receipt className="h-3 w-3 md:h-4 md:w-4 text-blue-600" />
              </div>
            </div>
            <p className="text-slate-500 text-[10px] md:text-xs mb-1 text-center md:text-left">Transactions</p>
            <p className="text-sm md:text-xl font-semibold text-slate-900 text-center md:text-left">
              {transactions.length}
            </p>
          </div>
        </div>

        {/* Quick Actions with Specific PIN Types */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 md:p-6 mb-6">
          <h3 className="text-base md:text-lg font-semibold text-slate-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {/* Fund Wallet */}
            <button
              onClick={() => setShowFundModal(true)}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center justify-center p-4 md:p-5 rounded-xl border-2 border-slate-200 hover:border-slate-900 hover:bg-slate-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:border-slate-200 disabled:hover:bg-white"
            >
              <div className="bg-slate-100 rounded-full p-2 md:p-3 mb-2 md:mb-3 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                <PlusCircle className="h-4 w-4 md:h-5 md:w-5" />
              </div>
              <span className="text-xs md:text-sm font-medium text-slate-700 group-hover:text-slate-900 text-center">
                Fund Wallet
              </span>
            </button>

            {/* Buy JAMB PIN */}
            <button
              onClick={() => router.push('/pin-purchase?type=jamb')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center justify-center p-4 md:p-5 rounded-xl border-2 border-slate-200 hover:border-emerald-600 hover:bg-emerald-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="bg-emerald-100 rounded-full p-2 md:p-3 mb-2 md:mb-3 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
                <span className="text-sm md:text-base font-bold">J</span>
              </div>
              <span className="text-xs md:text-sm font-medium text-slate-700 group-hover:text-emerald-700 text-center">
                Buy JAMB PIN
              </span>
            </button>

            {/* Buy WAEC PIN */}
            <button
              onClick={() => router.push('/pin-purchase?type=waec')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center justify-center p-4 md:p-5 rounded-xl border-2 border-slate-200 hover:border-blue-600 hover:bg-blue-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="bg-blue-100 rounded-full p-2 md:p-3 mb-2 md:mb-3 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <span className="text-sm md:text-base font-bold">W</span>
              </div>
              <span className="text-xs md:text-sm font-medium text-slate-700 group-hover:text-blue-700 text-center">
                Buy WAEC PIN
              </span>
            </button>

            {/* Pay Exam */}
            <button
              onClick={() => router.push('/exam-payment')}
              disabled={wallet?.status === 'SUSPENDED'}
              className="flex flex-col items-center justify-center p-4 md:p-5 rounded-xl border-2 border-slate-200 hover:border-purple-600 hover:bg-purple-50 transition-all group disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="bg-purple-100 rounded-full p-2 md:p-3 mb-2 md:mb-3 group-hover:bg-purple-600 group-hover:text-white transition-colors">
                <WalletIcon className="h-4 w-4 md:h-5 md:w-5" />
              </div>
              <span className="text-xs md:text-sm font-medium text-slate-700 group-hover:text-purple-700 text-center">
                Pay Exam
              </span>
            </button>
          </div>
        </div>

        {/* Recent Transactions with Filter */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="p-4 md:p-6 border-b border-slate-200">
            <div className="flex items-center justify-between">
              <h3 className="text-base md:text-lg font-semibold text-slate-900">
                Transactions
              </h3>
              
              <div className="flex items-center gap-2">
                {/* Filter Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs md:text-sm"
                    >
                      {filterLabels[transactionFilter]}
                      <ChevronDown className="ml-2 h-3 w-3 md:h-4 md:w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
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

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => router.push('/wallet/history')}
                  className="text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs md:text-sm"
                >
                  View All
                </Button>
              </div>
            </div>
          </div>
          
          <div className="p-4 md:p-6">
            {filteredTransactions.length > 0 ? (
              <TransactionList 
                transactions={filteredTransactions.slice(0, 10)} 
                showViewAll={false}
                onTransactionClick={(tx) => router.push(`/wallet/transactions/${tx.id}`)}
              />
            ) : (
              <div className="text-center py-12 md:py-16">
                <div className="bg-slate-100 rounded-full p-4 md:p-6 w-fit mx-auto mb-4">
                  <History className="h-8 w-8 md:h-10 md:w-10 text-slate-400" />
                </div>
                <h3 className="text-base md:text-lg font-semibold text-slate-900 mb-2">
                  No transactions for {filterLabels[transactionFilter].toLowerCase()}
                </h3>
                <p className="text-sm md:text-base text-slate-500 mb-6 max-w-sm mx-auto px-4">
                  {transactionFilter === 'all' 
                    ? 'Your transaction history will appear here once you start using your wallet'
                    : 'Try selecting a different time period to view transactions'
                  }
                </p>
                {transactionFilter === 'all' && (
                  <Button 
                    onClick={() => setShowFundModal(true)}
                    disabled={wallet?.status === 'SUSPENDED'}
                    className="bg-slate-900 text-white hover:bg-slate-800"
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
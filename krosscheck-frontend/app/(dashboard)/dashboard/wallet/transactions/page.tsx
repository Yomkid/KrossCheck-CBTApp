// src/app/(dashboard)/dashboard/wallet/transactions/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { TransactionList } from '../components/TransactionList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { walletService } from '@/lib/services/wallet.service';
import { WalletTransaction } from '@/lib/services/wallet.service';
import {
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  History,
  Settings,
  User,
  Wallet as WalletIcon,
  PlusCircle,
  Receipt,
  X,
  SlidersHorizontal,
  Calendar,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function TransactionHistoryPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [showFilters, setShowFilters] = useState(false);

  // Pagination
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const limit = 20;

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      const allTransactions = await walletService.getTransactions(limit * 5); // Get more for pagination demo
      setTransactions(allTransactions);

      // Calculate total pages
      setTotalPages(Math.ceil(allTransactions.length / limit));
    } catch (error) {
      console.error('Failed to fetch transactions:', error);
      toast.error('Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTransactions();
  }, []);

  const filteredTransactions = transactions.filter(tx => {
    if (search && !tx.reference.toLowerCase().includes(search.toLowerCase()) &&
      !tx.narration?.toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
    if (statusFilter !== 'all' && tx.status !== statusFilter) return false;
    return true;
  });

  // Paginate filtered transactions
  const paginatedTransactions = filteredTransactions.slice((page - 1) * limit, page * limit);
  const actualTotalPages = Math.ceil(filteredTransactions.length / limit);

  const handleExport = async () => {
    try {
      toast.info('Preparing export...');
      // Implement CSV/PDF export
      setTimeout(() => {
        toast.success('Export complete!');
      }, 1500);
    } catch (error) {
      toast.error('Failed to export transactions');
    }
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setStatusFilter('all');
    setPage(1);
  };

  const hasActiveFilters = search || typeFilter !== 'all' || statusFilter !== 'all';

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
      <div className="container mx-auto px-0 sm:px-6 py-0 sm:py-6 max-w-7xl">

        {/* Main Card Container */}
        <div className="bg-white rounded-none sm:rounded-3xl shadow-none sm:shadow-xl overflow-hidden min-h-screen sm:min-h-0 pb-24 sm:pb-8">

          {/* Header - Slate Background */}
          <div className="bg-slate-900 px-5 sm:px-8 pt-6 sm:pt-8 pb-6 sm:pb-8 relative overflow-hidden sticky top-0 z-40">
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-slate-700/30 rounded-full blur-2xl"></div>

            <div className="relative z-10">
              {/* Back Button & Title */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => router.back()}
                    className="p-2 hover:bg-white/10 rounded-full transition-colors"
                  >
                    <ArrowLeft className="h-5 w-5 text-white" />
                  </button>
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-white">
                      Transaction History
                    </h1>
                    <p className="text-sm text-white/60 mt-0.5">
                      {filteredTransactions.length} transaction{filteredTransactions.length !== 1 ? 's' : ''}
                    </p>
                  </div>
                </div>

                {/* Export Button - Desktop */}
                <Button
                  onClick={handleExport}
                  className="hidden sm:flex bg-white/10 text-white border border-white/20 hover:bg-white/20"
                  size="sm"
                >
                  <Download className="h-4 w-4 mr-2" />
                  Export
                </Button>
              </div>

              {/* Search Bar */}
              <div className="relative mb-4">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 h-5 w-5 text-white/40" />
                <input
                  type="text"
                  placeholder="Search by reference or description..."
                  className="w-full bg-white/10 border border-white/20 text-white placeholder:text-white/40 rounded-xl pl-12 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-white/30 transition-all"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    className="absolute right-4 top-1/2 transform -translate-y-1/2 p-1 hover:bg-white/10 rounded-full transition-colors"
                  >
                    <X className="h-4 w-4 text-white/60" />
                  </button>
                )}
              </div>

              {/* Filter Toggles */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={cn(
                    'flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-sm transition-all',
                    showFilters || hasActiveFilters
                      ? 'bg-white text-slate-900'
                      : 'bg-white/10 text-white border border-white/20 hover:bg-white/20'
                  )}
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="bg-blue-500 text-white text-xs px-1.5 py-0.5 rounded-full">
                      {[search ? 1 : 0, typeFilter !== 'all' ? 1 : 0, statusFilter !== 'all' ? 1 : 0].reduce((a, b) => a + b, 0)}
                    </span>
                  )}
                </button>

                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="flex items-center gap-2 px-4 py-2 bg-white/10 text-white border border-white/20 hover:bg-white/20 rounded-xl font-semibold text-sm transition-all"
                  >
                    <X className="h-4 w-4" />
                    Clear
                  </button>
                )}

                {/* Mobile Export */}
                <button
                  onClick={handleExport}
                  className="sm:hidden flex items-center gap-2 px-4 py-2 bg-white/10 text-white border border-white/20 hover:bg-white/20 rounded-xl font-semibold text-sm transition-all ml-auto"
                >
                  <Download className="h-4 w-4" />
                  Export
                </button>
              </div>
            </div>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="bg-slate-100 border-b border-slate-200 px-5 sm:px-8 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Type Filter */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-2 block">
                    Transaction Type
                  </label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="bg-white border-slate-300">
                      <SelectValue placeholder="All Types" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="CREDIT">Credits Only</SelectItem>
                      <SelectItem value="DEBIT">Debits Only</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="text-xs font-semibold text-slate-700 mb-2 block">
                    Status
                  </label>
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="bg-white border-slate-300">
                      <SelectValue placeholder="All Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="PENDING">Pending</SelectItem>
                      <SelectItem value="PAID">Completed</SelectItem>
                      <SelectItem value="VENDED">Vended</SelectItem>
                      <SelectItem value="FAILED">Failed</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Content Section */}
          <div className="px-5 sm:px-8 py-6">

            {/* Active Filters Summary */}
            {hasActiveFilters && (
              <div className="mb-4 flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold text-slate-600">Active filters:</span>
                {search && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
                    Search: "{search.slice(0, 20)}{search.length > 20 ? '...' : ''}"
                    <button onClick={() => setSearch('')} className="hover:bg-blue-200 rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {typeFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                    Type: {typeFilter}
                    <button onClick={() => setTypeFilter('all')} className="hover:bg-emerald-200 rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
                {statusFilter !== 'all' && (
                  <span className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">
                    Status: {statusFilter}
                    <button onClick={() => setStatusFilter('all')} className="hover:bg-purple-200 rounded-full p-0.5">
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                )}
              </div>
            )}

            {/* Transaction List */}
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="animate-pulse">
                    <div className="h-20 bg-slate-100 rounded-xl"></div>
                  </div>
                ))}
              </div>
            ) : paginatedTransactions.length > 0 ? (
              <>
                <TransactionList
                  transactions={paginatedTransactions}
                  loading={false}
                  showViewAll={false}
                  onTransactionClick={(tx) => router.push(`/dashboard/wallet/transactions/${tx.id}`)}
                />

                {/* Pagination */}
                {actualTotalPages > 1 && (
                  <div className="flex items-center justify-between mt-8 pt-6 border-t border-slate-200">
                    <div className="text-sm text-slate-600">
                      Page {page} of {actualTotalPages}
                      <span className="hidden sm:inline ml-2 text-slate-400">
                        • Showing {((page - 1) * limit) + 1}-{Math.min(page * limit, filteredTransactions.length)} of {filteredTransactions.length}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="border-slate-300"
                      >
                        <ChevronLeft className="h-4 w-4 sm:mr-2" />
                        <span className="hidden sm:inline">Previous</span>
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPage(p => Math.min(actualTotalPages, p + 1))}
                        disabled={page === actualTotalPages}
                        className="border-slate-300"
                      >
                        <span className="hidden sm:inline">Next</span>
                        <ChevronRight className="h-4 w-4 sm:ml-2" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-16">
                <div className="bg-slate-100 rounded-full p-6 w-fit mx-auto mb-4">
                  <History className="h-12 w-12 text-slate-400" />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  No transactions found
                </h3>
                <p className="text-sm text-slate-500 mb-6 max-w-sm mx-auto">
                  {hasActiveFilters
                    ? 'Try adjusting your filters to see more results'
                    : 'You don\'t have any transactions yet'
                  }
                </p>
                {hasActiveFilters && (
                  <Button
                    onClick={resetFilters}
                    className="bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            )}
          </div>

        </div>

        {/* Bottom Navigation - Mobile Only */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 z-50">
          <div className="flex items-center justify-around">
            <button
              onClick={() => router.push('/dashboard/wallet')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <WalletIcon className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Home</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/wallet/transactions')}
              className="flex flex-col items-center gap-1 text-slate-900">
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <History className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold">History</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/wallet')}
              className="flex flex-col items-center gap-1 -mt-8"
            >
              <div className="w-14 h-14 rounded-full bg-slate-900 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
                <PlusCircle className="h-7 w-7 text-white" />
              </div>
            </button>
            <button
              onClick={() => router.push('/dashboard/services')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <Receipt className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Services</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/profile')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <User className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Profile</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
// app/(dashboard)/dashboard/wallet/admin/transactions/page.tsx (FIXED)
'use client';

import { useState } from 'react';
import { TransactionsList } from '../components/TransactionsList';
import { adminWalletService } from '@/lib/services/admin-wallet.service';
import { format } from 'date-fns';

export default function AdminTransactionsPage() {
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState<{
    fromDate: string;
    toDate: string;
    status: string;
    type: '' | 'CREDIT' | 'DEBIT';
  }>({
    fromDate: '',
    toDate: '',
    status: '',
    type: '',
  });

  const handleExport = async () => {
    try {
      setExporting(true);
      
      // Prepare filters - only include type if it's not empty
      const exportFilters: {
        fromDate?: string;
        toDate?: string;
        status?: string;
        type?: 'CREDIT' | 'DEBIT';
      } = {};

      if (filters.fromDate) exportFilters.fromDate = filters.fromDate;
      if (filters.toDate) exportFilters.toDate = filters.toDate;
      if (filters.status) exportFilters.status = filters.status;
      if (filters.type) exportFilters.type = filters.type;

      const blob = await adminWalletService.exportTransactions(exportFilters);
      const filename = `transactions-${format(new Date(), 'yyyy-MM-dd')}.csv`;
      adminWalletService.downloadCSV(blob, filename);
    } catch (error) {
      alert('Failed to export transactions');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">All Transactions</h1>
          <p className="text-gray-600 mt-1">View and manage all wallet transactions</p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          {exporting ? (
            <>
              <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                  fill="none"
                />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                />
              </svg>
              Exporting...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              Export CSV
            </>
          )}
        </button>
      </div>

      {/* Date Filters for Export */}
      <div className="bg-white p-4 rounded-lg shadow">
        <h3 className="font-medium mb-3">Export Filters</h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">From Date</label>
            <input
              type="date"
              value={filters.fromDate}
              onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">To Date</label>
            <input
              type="date"
              value={filters.toDate}
              onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({ ...filters, status: e.target.value })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">All</option>
              <option value="PAID">Paid</option>
              <option value="PENDING">Pending</option>
              <option value="FAILED">Failed</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Type</label>
            <select
              value={filters.type}
              onChange={(e) => setFilters({ ...filters, type: e.target.value as '' | 'CREDIT' | 'DEBIT' })}
              className="w-full px-3 py-2 border rounded-lg"
            >
              <option value="">All</option>
              <option value="CREDIT">Credit</option>
              <option value="DEBIT">Debit</option>
            </select>
          </div>
        </div>
      </div>

      <TransactionsList />
    </div>
  );
}
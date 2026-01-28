// app/(dashboard)/dashboard/wallet/admin/reports/page.tsx
'use client';

import { useState } from 'react';
import { adminWalletService } from '@/lib/services/admin-wallet.service';
import { format } from 'date-fns';

export default function ReportsPage() {
  const [reportType, setReportType] = useState<'daily' | 'monthly'>('daily');
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), 'yyyy-MM'));
  const [loading, setLoading] = useState(false);
  const [dailyReport, setDailyReport] = useState<any>(null);
  const [monthlyReport, setMonthlyReport] = useState<any>(null);

  const loadDailyReport = async () => {
    try {
      setLoading(true);
      const data = await adminWalletService.getDailyReport(selectedDate);
      setDailyReport(data);
    } catch (error) {
      alert('Failed to load daily report');
    } finally {
      setLoading(false);
    }
  };

  const loadMonthlyReport = async () => {
    try {
      setLoading(true);
      const [year, month] = selectedMonth.split('-');
      const data = await adminWalletService.getMonthlyReport(parseInt(year), parseInt(month));
      setMonthlyReport(data);
    } catch (error) {
      alert('Failed to load monthly report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Financial Reports</h1>
        <p className="text-gray-600 mt-1">View daily and monthly transaction reports</p>
      </div>

      {/* Report Type Selector */}
      <div className="bg-white rounded-lg shadow">
        <div className="border-b">
          <div className="flex">
            <button
              onClick={() => setReportType('daily')}
              className={`px-6 py-3 font-medium ${
                reportType === 'daily'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Daily Report
            </button>
            <button
              onClick={() => setReportType('monthly')}
              className={`px-6 py-3 font-medium ${
                reportType === 'monthly'
                  ? 'border-b-2 border-blue-600 text-blue-600'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Monthly Report
            </button>
          </div>
        </div>

        <div className="p-6">
          {reportType === 'daily' ? (
            <div className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Select Date</label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    max={format(new Date(), 'yyyy-MM-dd')}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <button
                  onClick={loadDailyReport}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Generate Report'}
                </button>
              </div>

              {dailyReport && (
                <div className="space-y-4 mt-6">
                  {/* Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Transactions</p>
                      <p className="text-2xl font-bold">{dailyReport.summary.total}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Credits</p>
                      <p className="text-xl font-bold text-green-600">
                        {dailyReport.summary.byType.credits.count}
                      </p>
                      <p className="text-sm text-gray-600">
                        {adminWalletService.formatAmount(dailyReport.summary.byType.credits.amount)}
                      </p>
                    </div>
                    <div className="bg-red-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Debits</p>
                      <p className="text-xl font-bold text-red-600">
                        {dailyReport.summary.byType.debits.count}
                      </p>
                      <p className="text-sm text-gray-600">
                        {adminWalletService.formatAmount(dailyReport.summary.byType.debits.amount)}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Net Flow</p>
                      <p
                        className={`text-xl font-bold ${
                          dailyReport.summary.netFlow >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {adminWalletService.formatAmount(dailyReport.summary.netFlow)}
                      </p>
                    </div>
                  </div>

                  {/* By Category */}
                  <div className="bg-white border rounded-lg">
                    <div className="p-4 border-b">
                      <h3 className="font-bold">Breakdown by Category</h3>
                    </div>
                    <div className="p-4">
                      <div className="space-y-3">
                        {dailyReport.byCategory.map((cat: any) => (
                          <div key={cat.category} className="flex justify-between items-center">
                            <div>
                              <p className="font-medium">{cat.category.replace(/_/g, ' ')}</p>
                              <p className="text-sm text-gray-600">{cat.count} transactions</p>
                            </div>
                            <p className="font-bold">
                              {adminWalletService.formatAmount(cat.amount)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Status Breakdown */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-white border rounded-lg p-4">
                      <p className="text-sm text-gray-600">Paid</p>
                      <p className="text-2xl font-bold text-green-600">
                        {dailyReport.summary.byStatus.paid}
                      </p>
                    </div>
                    <div className="bg-white border rounded-lg p-4">
                      <p className="text-sm text-gray-600">Pending</p>
                      <p className="text-2xl font-bold text-yellow-600">
                        {dailyReport.summary.byStatus.pending}
                      </p>
                    </div>
                    <div className="bg-white border rounded-lg p-4">
                      <p className="text-sm text-gray-600">Failed</p>
                      <p className="text-2xl font-bold text-red-600">
                        {dailyReport.summary.byStatus.failed}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="block text-sm font-medium mb-1">Select Month</label>
                  <input
                    type="month"
                    value={selectedMonth}
                    onChange={(e) => setSelectedMonth(e.target.value)}
                    max={format(new Date(), 'yyyy-MM')}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <button
                  onClick={loadMonthlyReport}
                  disabled={loading}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Loading...' : 'Generate Report'}
                </button>
              </div>

              {monthlyReport && (
                <div className="space-y-4 mt-6">
                  {/* Monthly Summary */}
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <div className="bg-gray-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Transactions</p>
                      <p className="text-2xl font-bold">{monthlyReport.summary.total}</p>
                    </div>
                    <div className="bg-green-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Credits</p>
                      <p className="text-xl font-bold text-green-600">
                        {adminWalletService.formatAmount(
                          monthlyReport.summary.byType.credits.amount
                        )}
                      </p>
                    </div>
                    <div className="bg-red-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Total Debits</p>
                      <p className="text-xl font-bold text-red-600">
                        {adminWalletService.formatAmount(monthlyReport.summary.byType.debits.amount)}
                      </p>
                    </div>
                    <div className="bg-blue-50 p-4 rounded-lg">
                      <p className="text-sm text-gray-600">Net Flow</p>
                      <p
                        className={`text-xl font-bold ${
                          monthlyReport.summary.netFlow >= 0 ? 'text-green-600' : 'text-red-600'
                        }`}
                      >
                        {adminWalletService.formatAmount(monthlyReport.summary.netFlow)}
                      </p>
                    </div>
                  </div>

                  {/* Daily Breakdown - Simplified View */}
                  <div className="bg-white border rounded-lg">
                    <div className="p-4 border-b">
                      <h3 className="font-bold">Daily Activity</h3>
                    </div>
                    <div className="p-4 max-h-96 overflow-y-auto">
                      <div className="text-sm text-gray-600 mb-2">
                        Showing {monthlyReport.daily?.length || 0} days
                      </div>
                      <p className="text-sm text-gray-500">
                        View detailed daily breakdown in the data provided
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
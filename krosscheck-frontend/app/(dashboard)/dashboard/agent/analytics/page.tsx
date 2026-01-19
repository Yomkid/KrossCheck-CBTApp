// app/(dashboard)/agent/analytics/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentAnalytics } from '@/lib/services/agent.service';
import { useRouter } from 'next/navigation';

export default function AgentAnalyticsPage() {
  const router = useRouter();
  const { isApproved, isLoading: profileLoading } = useAgent();
  const [analytics, setAnalytics] = useState<AgentAnalytics | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [period, setPeriod] = useState<'day' | 'week' | 'month' | 'year'>('month');

  useEffect(() => {
    if (!profileLoading && !isApproved) {
      router.push('/dashboard/agent');
    }
  }, [isApproved, profileLoading, router]);

  const fetchAnalytics = async () => {
    try {
      setIsLoading(true);
      const data = await agentService.getAnalytics(period);
      setAnalytics(data);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch analytics:', err);
      setError('Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isApproved) {
      fetchAnalytics();
    }
  }, [period, isApproved]);

  if (profileLoading || !isApproved) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Analytics</h1>
        <p className="text-gray-600">Performance insights and trends</p>
      </div>

      {/* Period Selector */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-2">
          {(['day', 'week', 'month', 'year'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg font-medium transition ${
                period === p
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : analytics ? (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-sm text-gray-600 mb-1">Total Sales</p>
              <p className="text-3xl font-bold">{analytics.totalSales}</p>
              <p className="text-xs text-gray-500 mt-2">
                {new Date(analytics.startDate).toLocaleDateString()} - {new Date(analytics.endDate).toLocaleDateString()}
              </p>
            </div>

            <div className="bg-white rounded-lg shadow p-6">
              <p className="text-sm text-gray-600 mb-1">Total Commission</p>
              <p className="text-3xl font-bold text-green-600">
                {agentService.formatCurrency(analytics.totalCommission)}
              </p>
              <p className="text-xs text-gray-500 mt-2">
                {new Date(analytics.startDate).toLocaleDateString()} - {new Date(analytics.endDate).toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Sales by Service */}
          <div className="bg-white rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 border-b">
              <h2 className="text-lg font-semibold">Sales by Service</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Service</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sales Count</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {analytics.salesByService.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-6 py-8 text-center text-gray-500">
                        No sales data available for this period
                      </td>
                    </tr>
                  ) : (
                    analytics.salesByService.map((item, index) => (
                      <tr key={index} className="hover:bg-gray-50">
                        <td className="px-6 py-4 text-sm text-gray-900">
                          <div>{item.service}</div>
                          <div className="text-xs text-gray-500">{item.serviceCode}</div>
                        </td>
                        <td className="px-6 py-4 text-sm text-right font-semibold">
                          {item.count}
                        </td>
                        <td className="px-6 py-4 text-sm text-right font-semibold text-green-600">
                          {agentService.formatCurrency(item.totalAmount)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500">No analytics data available</p>
        </div>
      )}
    </div>
  );
}
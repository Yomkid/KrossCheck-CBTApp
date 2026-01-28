// components/dashboard/wallet/admin/DashboardOverview.tsx
'use client';

import { useEffect, useState } from 'react';
import { adminWalletService, DashboardOverview } from '@/lib/services/admin-wallet.service';

export function WalletDashboardOverview() {
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await adminWalletService.getDashboard();
      setDashboard(data);
    } catch (error) {
      console.error('Failed to load dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div>Loading...</div>;
  if (!dashboard) return <div>Failed to load dashboard</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Total Wallets */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-sm font-medium text-gray-500">Total Wallets</h3>
        <p className="text-3xl font-bold mt-2">{dashboard.wallets.total}</p>
        <p className="text-sm text-gray-600 mt-1">
          {dashboard.wallets.active} active, {dashboard.wallets.suspended} suspended
        </p>
      </div>

      {/* Total Balance */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-sm font-medium text-gray-500">Total Balance</h3>
        <p className="text-3xl font-bold mt-2">
          {adminWalletService.formatAmount(dashboard.balance.total)}
        </p>
        <p className="text-sm text-gray-600 mt-1">{dashboard.balance.currency}</p>
      </div>

      {/* Today's Transactions */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-sm font-medium text-gray-500">Today's Transactions</h3>
        <p className="text-3xl font-bold mt-2">{dashboard.today.transactionCount}</p>
        <p className="text-sm text-gray-600 mt-1">
          Volume: {adminWalletService.formatAmount(dashboard.today.transactionVolume)}
        </p>
      </div>

      {/* Alerts */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h3 className="text-sm font-medium text-gray-500">Pending Transactions</h3>
        <p className="text-3xl font-bold mt-2 text-yellow-600">
          {dashboard.alerts.pendingTransactions}
        </p>
        <p className="text-sm text-gray-600 mt-1">Requires attention</p>
      </div>
    </div>
  );
}
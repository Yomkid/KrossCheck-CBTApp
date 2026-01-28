// app/(dashboard)/dashboard/wallet/admin/reconciliation/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { ReconciliationPanel } from '../components/ReconciliationPanel';
import { reconciliationService, ReconciliationReport } from '@/lib/services/wallet-reconciliation.service';

export default function ReconciliationPage() {
  const [report, setReport] = useState<ReconciliationReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReport();
  }, []);

  const loadReport = async () => {
    try {
      setLoading(true);
      const data = await reconciliationService.getReport();
      setReport(data);
    } catch (error) {
      console.error('Failed to load report:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Payment Reconciliation</h1>
        <p className="text-gray-600 mt-1">
          Verify and credit payments that failed webhook processing
        </p>
      </div>

      {/* Overview Stats */}
      {!loading && report && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Total Transactions</h3>
            <p className="text-3xl font-bold mt-2">{report.totalTransactions}</p>
            <p className="text-sm text-gray-600 mt-1">
              Amount: {reconciliationService.formatAmount(report.totalAmount)}
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Normal Transactions</h3>
            <p className="text-3xl font-bold mt-2 text-blue-600">{report.normalTransactions}</p>
            <p className="text-sm text-gray-600 mt-1">
              Amount: {reconciliationService.formatAmount(report.normalAmount)}
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-500">Reconciled Transactions</h3>
            <p className="text-3xl font-bold mt-2 text-green-600">
              {report.reconciledTransactions}
            </p>
            <p className="text-sm text-gray-600 mt-1">
              Amount: {reconciliationService.formatAmount(report.reconciledAmount)}
            </p>
          </div>
        </div>
      )}

      {/* Info Card */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">ℹ️ What is Reconciliation?</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>
            • <strong>Single Payment:</strong> Verify individual payments by Paystack reference
          </li>
          <li>
            • <strong>Bulk Reconciliation:</strong> Process all failed webhook payments in a date
            range
          </li>
          <li>• Only wallet funding transactions are processed (pin purchases are skipped)</li>
          <li>• Already processed payments are safely ignored (no duplicate credits)</li>
          <li>• Customers receive email notifications when wallets are credited</li>
        </ul>
      </div>

      <ReconciliationPanel />
    </div>
  );
}
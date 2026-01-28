// components/dashboard/wallet/admin/ReconciliationPanel.tsx
'use client';

import { useState } from 'react';
import { reconciliationService, ReconciliationResult } from '@/lib/services/wallet-reconciliation.service';
import { format } from 'date-fns';

export function ReconciliationPanel() {
  const [activeTab, setActiveTab] = useState<'single' | 'bulk'>('single');
  const [reference, setReference] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReconciliationResult | null>(null);
  const [bulkResults, setBulkResults] = useState<any>(null);

  const handleSingleReconciliation = async () => {
    if (!reference) return;

    try {
      setLoading(true);
      setResult(null);
      const data = await reconciliationService.verifyPayment(reference);
      setResult(data);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Verification failed');
    } finally {
      setLoading(false);
    }
  };

  const handleBulkReconciliation = async () => {
    if (!fromDate || !toDate) {
      alert('Please select both dates');
      return;
    }

    try {
      setLoading(true);
      setBulkResults(null);
      const data = await reconciliationService.bulkReconcile(fromDate, toDate);
      setBulkResults(data);
    } catch (error: any) {
      alert(error.response?.data?.message || 'Bulk reconciliation failed');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colors = {
      credited: 'bg-green-100 text-green-800',
      already_processed: 'bg-blue-100 text-blue-800',
      payment_failed: 'bg-red-100 text-red-800',
      not_found: 'bg-gray-100 text-gray-800',
      not_wallet_funding: 'bg-yellow-100 text-yellow-800',
    };
    return colors[status as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  return (
    <div className="bg-white rounded-lg shadow">
      {/* Tabs */}
      <div className="border-b">
        <div className="flex">
          <button
            onClick={() => setActiveTab('single')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'single'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Single Payment
          </button>
          <button
            onClick={() => setActiveTab('bulk')}
            className={`px-6 py-3 font-medium ${
              activeTab === 'bulk'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Bulk Reconciliation
          </button>
        </div>
      </div>

      <div className="p-6">
        {activeTab === 'single' ? (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold mb-2">Verify Single Payment</h3>
              <p className="text-sm text-gray-600 mb-4">
                Enter the Paystack reference to verify and credit the payment
              </p>

              <div className="flex gap-2">
                <input
                  type="text"
                  value={reference}
                  onChange={(e) => setReference(e.target.value)}
                  placeholder="Enter Paystack reference (e.g., xyz123abc456)"
                  className="flex-1 px-4 py-2 border rounded-lg"
                />
                <button
                  onClick={handleSingleReconciliation}
                  disabled={loading || !reference}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Verifying...' : 'Verify'}
                </button>
              </div>
            </div>

            {/* Single Result */}
            {result && (
              <div className="mt-6 p-4 border rounded-lg">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <p className="font-medium">Reference: {result.reference}</p>
                    {result.userEmail && (
                      <p className="text-sm text-gray-600">{result.userEmail}</p>
                    )}
                  </div>
                  <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(result.status)}`}>
                    {reconciliationService.getStatusLabel(result.status)}
                  </span>
                </div>

                <p className="text-sm mb-2">{result.message}</p>

                {result.amount && (
                  <p className="text-lg font-bold text-green-600">
                    Amount: {reconciliationService.formatAmount(result.amount)}
                  </p>
                )}

                {result.success && result.status === 'credited' && (
                  <div className="mt-4 p-3 bg-green-50 border border-green-200 rounded">
                    <p className="text-sm text-green-800">
                      ✓ Wallet credited successfully. Customer will receive an email notification.
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-bold mb-2">Bulk Reconciliation</h3>
              <p className="text-sm text-gray-600 mb-4">
                Reconcile all wallet funding transactions in a date range
              </p>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-1">From Date</label>
                  <input
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">To Date</label>
                  <input
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                    className="w-full px-4 py-2 border rounded-lg"
                  />
                </div>
              </div>

              <button
                onClick={handleBulkReconciliation}
                disabled={loading || !fromDate || !toDate}
                className="w-full px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Reconciling...' : 'Start Bulk Reconciliation'}
              </button>
            </div>

            {/* Bulk Results */}
            {bulkResults && (
              <div className="mt-6 space-y-4">
                {/* Summary */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-bold mb-3">Summary</h4>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div>
                      <p className="text-sm text-gray-600">Total Processed</p>
                      <p className="text-2xl font-bold">{bulkResults.summary.total}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Credited</p>
                      <p className="text-2xl font-bold text-green-600">
                        {bulkResults.summary.credited}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Already Processed</p>
                      <p className="text-2xl font-bold text-blue-600">
                        {bulkResults.summary.alreadyProcessed}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Failed</p>
                      <p className="text-2xl font-bold text-red-600">
                        {bulkResults.summary.failed}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Not Wallet Funding</p>
                      <p className="text-2xl font-bold text-yellow-600">
                        {bulkResults.summary.notWalletFunding}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600">Total Amount Credited</p>
                      <p className="text-2xl font-bold text-green-600">
                        {reconciliationService.formatAmount(bulkResults.summary.totalAmountCredited)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Individual Results */}
                <div>
                  <h4 className="font-bold mb-2">Transaction Details</h4>
                  <div className="max-h-96 overflow-y-auto space-y-2">
                    {bulkResults.results.map((res: ReconciliationResult, index: number) => (
                      <div key={index} className="p-3 border rounded-lg">
                        <div className="flex justify-between items-start">
                          <div className="flex-1">
                            <p className="font-mono text-sm">{res.reference}</p>
                            {res.userEmail && (
                              <p className="text-xs text-gray-600">{res.userEmail}</p>
                            )}
                            <p className="text-xs text-gray-500 mt-1">{res.message}</p>
                          </div>
                          <div className="text-right ml-4">
                            {res.amount && (
                              <p className="font-bold text-sm mb-1">
                                {reconciliationService.formatAmount(res.amount)}
                              </p>
                            )}
                            <span
                              className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(
                                res.status
                              )}`}
                            >
                              {reconciliationService.getStatusLabel(res.status)}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
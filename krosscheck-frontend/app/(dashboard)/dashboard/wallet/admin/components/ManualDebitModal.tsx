// components/dashboard/wallet/admin/ManualDebitModal.tsx
'use client';

import { useState } from 'react';
import { adminWalletService } from '@/lib/services/admin-wallet.service';

interface Props {
  userId: string;
  userName: string;
  currentBalance: number;
  onSuccess: () => void;
  onClose: () => void;
}

export function ManualDebitModal({
  userId,
  userName,
  currentBalance,
  onSuccess,
  onClose,
}: Props) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const amountNum = parseFloat(amount);

    // Validate amount
    if (amountNum > currentBalance) {
      setError('Amount exceeds current balance');
      return;
    }

    try {
      setLoading(true);
      await adminWalletService.manualDebit(userId, {
        amount: amountNum,
        reason,
        sendNotification: true,
      });

      alert('Wallet debited successfully!');
      onSuccess();
      onClose();
    } catch (error: any) {
      setError(error.response?.data?.message || 'Failed to debit wallet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-4 text-red-600">Debit Wallet</h2>
        <p className="text-gray-600 mb-2">User: {userName}</p>
        <p className="text-sm text-gray-500 mb-4">
          Current Balance: {adminWalletService.formatAmount(currentBalance)}
        </p>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Amount (NGN)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
              max={currentBalance}
              step="0.01"
              required
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
              placeholder="1000"
            />
            {parseFloat(amount) > 0 && (
              <p className="text-xs text-gray-500 mt-1">
                New balance: {adminWalletService.formatAmount(currentBalance - parseFloat(amount))}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">
              Reason (min 10 characters) <span className="text-red-500">*</span>
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={10}
              required
              rows={3}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-red-500"
              placeholder="Correction for duplicate credit - Ticket #12345"
            />
            <p className="text-xs text-gray-500 mt-1">
              {reason.length}/10 characters minimum
            </p>
          </div>

          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-sm text-yellow-800">
              ⚠️ Warning: This action will deduct funds from the user's wallet. Make sure you have
              proper authorization.
            </p>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || !amount || reason.length < 10 || parseFloat(amount) > currentBalance}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Processing...' : 'Debit Wallet'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
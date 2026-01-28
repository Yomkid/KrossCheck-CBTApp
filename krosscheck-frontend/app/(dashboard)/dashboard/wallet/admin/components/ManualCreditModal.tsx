// components/dashboard/wallet/admin/ManualCreditModal.tsx
'use client';

import { useState } from 'react';
import { adminWalletService } from '@/lib/services/admin-wallet.service';

interface Props {
  userId: string;
  userName: string;
  onSuccess: () => void;
  onClose: () => void;
}

export function ManualCreditModal({ userId, userName, onSuccess, onClose }: Props) {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setLoading(true);
      await adminWalletService.manualCredit(userId, {
        amount: parseFloat(amount),
        reason,
        sendNotification: true,
      });

      alert('Wallet credited successfully!');
      onSuccess();
      onClose();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to credit wallet');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg max-w-md w-full p-6">
        <h2 className="text-xl font-bold mb-4">Credit Wallet</h2>
        <p className="text-gray-600 mb-4">User: {userName}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Amount (NGN)</label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              min="1"
              step="0.01"
              required
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="5000"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Reason (min 10 characters)</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              minLength={10}
              required
              rows={3}
              className="w-full px-4 py-2 border rounded-lg"
              placeholder="Refund for failed transaction - Ticket #12345"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={loading || !amount || reason.length < 10}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
            >
              {loading ? 'Processing...' : 'Credit Wallet'}
            </button>
            <button
              type="button"
              onClick={onClose}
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
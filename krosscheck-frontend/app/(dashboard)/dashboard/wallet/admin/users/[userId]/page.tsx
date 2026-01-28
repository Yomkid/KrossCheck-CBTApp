// app/(dashboard)/dashboard/wallet/admin/users/[userId]/page.tsx (COMPLETE)
'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { adminWalletService, UserWalletDetails } from '@/lib/services/admin-wallet.service';
import { ManualCreditModal } from '../../components/ManualCreditModal';
import { ManualDebitModal } from '../../components/ManualDebitModal';
import { TransactionsList } from '../../components/TransactionsList';

export default function UserWalletDetailsPage() {
  const params = useParams();
  const userId = params.userId as string;

  const [details, setDetails] = useState<UserWalletDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreditModal, setShowCreditModal] = useState(false);
  const [showDebitModal, setShowDebitModal] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [lockReason, setLockReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    loadUserWallet();
  }, [userId]);

  const loadUserWallet = async () => {
    try {
      setLoading(true);
      const data = await adminWalletService.getUserWallet(userId);
      setDetails(data);
    } catch (error) {
      console.error('Failed to load user wallet:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLockWallet = async () => {
    if (lockReason.length < 10) {
      alert('Reason must be at least 10 characters');
      return;
    }

    try {
      setActionLoading(true);
      await adminWalletService.lockWallet(userId, lockReason);
      alert('Wallet locked successfully');
      setShowLockModal(false);
      setLockReason('');
      loadUserWallet();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to lock wallet');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUnlockWallet = async () => {
    if (!confirm('Are you sure you want to unlock this wallet?')) return;

    try {
      setActionLoading(true);
      await adminWalletService.unlockWallet(userId);
      alert('Wallet unlocked successfully');
      loadUserWallet();
    } catch (error: any) {
      alert(error.response?.data?.message || 'Failed to unlock wallet');
    } finally {
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-1/4"></div>
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="grid grid-cols-3 gap-4">
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
            <div className="h-32 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  if (!details) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-600">User not found</p>
        </div>
      </div>
    );
  }

  const isLocked = details.wallet.status === 'SUSPENDED';

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-bold">{details.user.name}</h1>
          <p className="text-gray-600">{details.user.email}</p>
          {details.user.phone && <p className="text-gray-500 text-sm">{details.user.phone}</p>}
          <p className="text-xs text-gray-400 mt-1">
            User ID: {details.user.id}
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setShowCreditModal(true)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            Credit Wallet
          </button>
          <button
            onClick={() => setShowDebitModal(true)}
            disabled={isLocked}
            className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
          >
            Debit Wallet
          </button>
          {isLocked ? (
            <button
              onClick={handleUnlockWallet}
              disabled={actionLoading}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {actionLoading ? 'Unlocking...' : 'Unlock Wallet'}
            </button>
          ) : (
            <button
              onClick={() => setShowLockModal(true)}
              className="px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700"
            >
              Lock Wallet
            </button>
          )}
        </div>
      </div>

      {/* Lock Warning */}
      {isLocked && details.wallet.lockInfo && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-red-600 mt-0.5"
              fill="currentColor"
              viewBox="0 0 20 20"
            >
              <path
                fillRule="evenodd"
                d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z"
                clipRule="evenodd"
              />
            </svg>
            <div>
              <p className="font-medium text-red-900">Wallet Locked</p>
              <p className="text-sm text-red-700 mt-1">
                Reason: {details.wallet.lockInfo.reason}
              </p>
              <p className="text-xs text-red-600 mt-1">
                Locked at: {new Date(details.wallet.lockInfo.lockedAt).toLocaleString()}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Wallet Info */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Wallet Information</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Balance</p>
            <p className="text-2xl font-bold">
              {adminWalletService.formatAmount(details.wallet.balance)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Status</p>
            <span
              className={`inline-block px-3 py-1 rounded text-sm font-medium ${
                isLocked ? 'bg-red-100 text-red-800' : 'bg-green-100 text-green-800'
              }`}
            >
              {details.wallet.status}
            </span>
          </div>
          <div>
            <p className="text-sm text-gray-600">Currency</p>
            <p className="text-lg font-medium">{details.wallet.currency}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Wallet ID</p>
            <p className="text-sm font-mono">{details.wallet.id}</p>
          </div>
        </div>
      </div>

      {/* Limits */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Wallet Limits</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <p className="text-sm text-gray-600">Max Balance</p>
            <p className="text-lg font-bold">
              {adminWalletService.formatAmount(details.wallet.limits.maxBalance)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Max Transaction</p>
            <p className="text-lg font-bold">
              {adminWalletService.formatAmount(details.wallet.limits.maxTransaction)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Daily Limit</p>
            <p className="text-lg font-bold">
              {adminWalletService.formatAmount(details.wallet.limits.dailyLimit)}
            </p>
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Statistics</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-green-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Credit</p>
            <p className="text-xl font-bold text-green-600">
              {adminWalletService.formatAmount(details.statistics.totalCredit)}
            </p>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Debit</p>
            <p className="text-xl font-bold text-red-600">
              {adminWalletService.formatAmount(details.statistics.totalDebit)}
            </p>
          </div>
          <div className="bg-blue-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600">Total Transactions</p>
            <p className="text-xl font-bold text-blue-600">
              {details.statistics.transactionCount}
            </p>
          </div>
        </div>
      </div>

      {/* Transactions */}
      <TransactionsList userId={userId} limit={100} />

      {/* Modals */}
      {showCreditModal && (
        <ManualCreditModal
          userId={userId}
          userName={details.user.name}
          onSuccess={loadUserWallet}
          onClose={() => setShowCreditModal(false)}
        />
      )}

      {showDebitModal && (
        <ManualDebitModal
          userId={userId}
          userName={details.user.name}
          currentBalance={details.wallet.balance}
          onSuccess={loadUserWallet}
          onClose={() => setShowDebitModal(false)}
        />
      )}

      {showLockModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-md w-full p-6">
            <h2 className="text-xl font-bold mb-4 text-yellow-600">Lock Wallet</h2>
            <p className="text-gray-600 mb-4">User: {details.user.name}</p>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Reason (min 10 characters)
                </label>
                <textarea
                  value={lockReason}
                  onChange={(e) => setLockReason(e.target.value)}
                  minLength={10}
                  required
                  rows={3}
                  className="w-full px-4 py-2 border rounded-lg"
                  placeholder="Suspicious activity detected - Multiple rapid transactions"
                />
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleLockWallet}
                  disabled={actionLoading || lockReason.length < 10}
                  className="flex-1 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 disabled:opacity-50"
                >
                  {actionLoading ? 'Locking...' : 'Lock Wallet'}
                </button>
                <button
                  onClick={() => {
                    setShowLockModal(false);
                    setLockReason('');
                  }}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
// app/(dashboard)/dashboard/wallet/admin/users/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { adminWalletService, WalletUser } from '@/lib/services/admin-wallet.service';

export default function AdminUsersPage() {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WalletUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const handleSearch = async () => {
    if (query.length < 2) {
      alert('Please enter at least 2 characters');
      return;
    }

    try {
      setLoading(true);
      setSearched(true);
      const users = await adminWalletService.searchUsers(query);
      setResults(users);
    } catch (error) {
      console.error('Search failed:', error);
      alert('Failed to search users');
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = (userId: string) => {
    router.push(`/dashboard/wallet/admin/users/${userId}`);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">User Management</h1>
        <p className="text-gray-600 mt-1">Search and manage user wallets</p>
      </div>

      {/* Search Box */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-bold mb-4">Search Users</h2>
        <p className="text-sm text-gray-600 mb-4">
          Search by email, phone number, or wallet ID
        </p>

        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Enter email, phone, or wallet ID..."
            className="flex-1 px-4 py-3 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          />
          <button
            onClick={handleSearch}
            disabled={loading || query.length < 2}
            className="px-8 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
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
                Searching...
              </span>
            ) : (
              'Search'
            )}
          </button>
        </div>

        {/* Search Tips */}
        <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
          <p className="text-sm text-blue-800">
            <strong>💡 Search Tips:</strong>
          </p>
          <ul className="text-sm text-blue-700 mt-2 space-y-1">
            <li>• Use full or partial email address</li>
            <li>• Use phone number (e.g., 08012345678)</li>
            <li>• Use wallet ID for exact match</li>
          </ul>
        </div>
      </div>

      {/* Search Results */}
      {searched && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b">
            <h3 className="text-lg font-bold">
              Search Results ({results.length} {results.length === 1 ? 'user' : 'users'} found)
            </h3>
          </div>

          {results.length > 0 ? (
            <div className="divide-y">
              {results.map((user) => (
                <div
                  key={user.id}
                  onClick={() => handleUserClick(user.id)}
                  className="p-6 hover:bg-gray-50 cursor-pointer transition-colors"
                >
                  <div className="flex justify-between items-start">
                    {/* User Info */}
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        {/* Avatar */}
                        <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                          <span className="text-blue-600 font-bold text-lg">
                            {user.name ? user.name.charAt(0).toUpperCase() : user.email.charAt(0).toUpperCase()}
                          </span>
                        </div>

                        {/* Name & Email */}
                        <div>
                          <p className="font-semibold text-lg">{user.name || 'No Name'}</p>
                          <p className="text-gray-600 text-sm">{user.email}</p>
                          {user.phone && (
                            <p className="text-gray-500 text-xs mt-1">{user.phone}</p>
                          )}
                        </div>
                      </div>

                      {/* User ID */}
                      <p className="text-xs text-gray-400 font-mono">ID: {user.id}</p>
                    </div>

                    {/* Wallet Info */}
                    {user.wallet ? (
                      <div className="text-right ml-4">
                        <p className="text-2xl font-bold text-gray-900">
                          {adminWalletService.formatAmount(user.wallet.balance)}
                        </p>
                        <span
                          className={`inline-block mt-2 px-3 py-1 rounded-full text-xs font-semibold ${
                            user.wallet.status === 'ACTIVE'
                              ? 'bg-green-100 text-green-800'
                              : 'bg-red-100 text-red-800'
                          }`}
                        >
                          {user.wallet.status}
                        </span>
                        <p className="text-xs text-gray-500 mt-2 font-mono">
                          Wallet: {user.wallet.id.substring(0, 8)}...
                        </p>
                      </div>
                    ) : (
                      <div className="text-right ml-4">
                        <p className="text-sm text-gray-500 italic">No wallet</p>
                      </div>
                    )}
                  </div>

                  {/* View Details Button */}
                  <div className="mt-4">
                    <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium">
                      View Details →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center">
              <svg
                className="mx-auto h-12 w-12 text-gray-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
                />
              </svg>
              <h3 className="mt-4 text-lg font-medium text-gray-900">No users found</h3>
              <p className="mt-2 text-sm text-gray-500">
                Try searching with a different email, phone, or wallet ID
              </p>
            </div>
          )}
        </div>
      )}

      {/* Empty State - Before Search */}
      {!searched && (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <svg
            className="mx-auto h-16 w-16 text-gray-300"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
            />
          </svg>
          <h3 className="mt-4 text-lg font-medium text-gray-900">
            Search for users to get started
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Enter an email, phone number, or wallet ID in the search box above
          </p>
        </div>
      )}
    </div>
  );
}
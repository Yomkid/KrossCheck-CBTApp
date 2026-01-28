// components/dashboard/wallet/admin/UserSearch.tsx
'use client';

import { useState } from 'react';
import { adminWalletService, WalletUser } from '@/lib/services/admin-wallet.service';
import { useRouter } from 'next/navigation';

export function UserSearch() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WalletUser[]>([]);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSearch = async () => {
    if (query.length < 2) return;

    try {
      setLoading(true);
      const users = await adminWalletService.searchUsers(query);
      setResults(users);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUserClick = (userId: string) => {
    router.push(`/dashboard/wallet/admin/users/${userId}`);
  };

  return (
    <div className="bg-white p-6 rounded-lg shadow">
      <h2 className="text-xl font-bold mb-4">Search Users</h2>
      
      <div className="flex gap-2 mb-4">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Search by email, phone, or wallet ID..."
          className="flex-1 px-4 py-2 border rounded-lg"
        />
        <button
          onClick={handleSearch}
          disabled={loading || query.length < 2}
          className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Searching...' : 'Search'}
        </button>
      </div>

      {results.length > 0 && (
        <div className="space-y-2">
          {results.map((user) => (
            <div
              key={user.id}
              onClick={() => handleUserClick(user.id)}
              className="p-4 border rounded-lg hover:bg-gray-50 cursor-pointer"
            >
              <div className="flex justify-between items-start">
                <div>
                  <p className="font-medium">{user.name}</p>
                  <p className="text-sm text-gray-600">{user.email}</p>
                  {user.phone && <p className="text-sm text-gray-500">{user.phone}</p>}
                </div>
                {user.wallet && (
                  <div className="text-right">
                    <p className="font-bold">
                      {adminWalletService.formatAmount(user.wallet.balance)}
                    </p>
                    <span
                      className={`text-xs px-2 py-1 rounded ${
                        user.wallet.status === 'ACTIVE'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {user.wallet.status}
                    </span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
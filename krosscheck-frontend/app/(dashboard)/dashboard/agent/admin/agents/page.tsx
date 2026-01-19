// app/(dashboard)/agent/admin/agents/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile } from '@/lib/services/agent.service';

export default function AllAgentsAdmin() {
  const router = useRouter();
  const { canManageAgents } = useAgent();
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (!canManageAgents) {
      router.push('/dashboard');
    }
  }, [canManageAgents, router]);

  const fetchAgents = async () => {
    try {
      setIsLoading(true);
      const data = await agentService.getAllAgents({
        page,
        limit: 20,
        search: searchQuery || undefined,
      });

      setAgents(data.agents);
      setTotalPages(data.pagination.pages);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch agents:', err);
      setError('Failed to load agents');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (canManageAgents) {
      fetchAgents();
    }
  }, [page, canManageAgents]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAgents();
  };

  if (!canManageAgents) {
    return null;
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">All Agents</h1>
        <p className="text-gray-600">Manage all approved agents</p>
      </div>

      {/* Search */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <form onSubmit={handleSearch} className="flex gap-4">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, or account..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Search
          </button>
        </form>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Agents Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : agents.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No agents found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Agent</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sales</th>
                    <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Commission</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Rate</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {agents.map((agent) => (
                    <tr key={agent.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-gray-900">
                          {agent.type === 'BUSINESS' ? agent.businessName : agent.accountName}
                        </div>
                        <div className="text-gray-500 font-mono text-xs">
                          {agent.userId.slice(0, 12)}...
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                          agent.type === 'BUSINESS' 
                            ? 'bg-purple-100 text-purple-800' 
                            : 'bg-blue-100 text-blue-800'
                        }`}>
                          {agent.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-right font-semibold">
                        {agent.totalSales}
                      </td>
                      <td className="px-6 py-4 text-sm text-right font-semibold text-green-600">
                        {agentService.formatCurrency(agent.totalCommission)}
                      </td>
                      <td className="px-6 py-4 text-sm text-center font-semibold">
                        {agent.customCommissionRate || 33}%
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full bg-${agentService.getStatusColor(agent.status)}-100 text-${agentService.getStatusColor(agent.status)}-800`}>
                          {agentService.getStatusText(agent.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => router.push(`/dashboard/agent/admin/applications/${agent.id}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-6 py-4 border-t">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page === 1}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="text-sm text-gray-600">
                  Page {page} of {totalPages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  className="px-4 py-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
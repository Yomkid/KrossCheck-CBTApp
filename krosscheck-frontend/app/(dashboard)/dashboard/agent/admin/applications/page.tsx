// app/(dashboard)/agent/admin/applications/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile, AgentStatus } from '@/lib/services/agent.service';

export default function AgentApplicationsAdmin() {
  const router = useRouter();
  const { canManageAgents } = useAgent();
  const [applications, setApplications] = useState<AgentProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'ALL'>('PENDING');

  // Check admin permission
  // useEffect(() => {
  //   if (!canManageAgents) {
  //     router.push('/dashboard');
  //   }
  // }, [canManageAgents, router]);

  const fetchApplications = async () => {
    try {
      setIsLoading(true);
      const data = await agentService.getApplications({
        status: statusFilter === 'ALL' ? undefined : statusFilter,
        page,
        limit: 20,
      });

      setApplications(data.agents);
      setTotalPages(data.pagination.pages);
      setError(null);
    } catch (err: any) {
      console.error('Failed to fetch applications:', err);
      setError('Failed to load applications');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // if (canManageAgents) {
      fetchApplications();
    // }
  }, [page, statusFilter]);

  // if (!canManageAgents) {
  //   return null;
  // }
  // useEffect(() => {
  //   if (canManageAgents) {
  //     fetchApplications();
  //   }
  // }, [page, statusFilter, canManageAgents]);

  // if (!canManageAgents) {
  //   return null;
  // }

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Agent Applications</h1>
        <p className="text-gray-600">Review and manage agent applications</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 mb-6">
        <div className="flex gap-4 items-center flex-wrap">
          <label className="text-sm font-medium text-gray-700">Filter by Status:</label>
          <div className="flex gap-2 flex-wrap">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED', 'SUSPENDED'] as const).map((status) => (
              <button
                key={status}
                onClick={() => {
                  setStatusFilter(status);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-lg font-medium transition ${statusFilter === status
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {/* Applications Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : applications.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-gray-500">No applications found</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Applicant</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {applications.map((app) => (
                    <tr key={app.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-gray-900">
                          {app.type === 'BUSINESS' ? app.businessName : `User ${app.userId.slice(0, 8)}...`}
                        </div>
                        <div className="text-gray-500">{app.accountName}</div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-900">
                        <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${app.type === 'BUSINESS'
                            ? 'bg-purple-100 text-purple-800'
                            : 'bg-blue-100 text-blue-800'
                          }`}>
                          {app.type}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {app.submittedAt
                          ? new Date(app.submittedAt).toLocaleDateString('en-NG')
                          : 'N/A'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${app.status === 'APPROVED'
                            ? 'bg-green-100 text-green-800'
                            : app.status === 'PENDING'
                              ? 'bg-yellow-100 text-yellow-800'
                              : app.status === 'REJECTED'
                                ? 'bg-red-100 text-red-800'
                                : app.status === 'SUSPENDED'
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-gray-100 text-gray-800'
                          }`}>
                          {agentService.getStatusText(app.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <button
                          onClick={() => router.push(`/agent/admin/applications/${app.id}`)}
                          className="text-blue-600 hover:text-blue-800 font-medium"
                        >
                          View Details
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
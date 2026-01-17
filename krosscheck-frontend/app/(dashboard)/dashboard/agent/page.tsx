// app/(dashboard)/agent/page.tsx
'use client';

import { useAgent } from '@/hooks/use-agent';
import { agentService } from '@/lib/services/agent.service';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function AgentDashboard() {
  const { profile, summary, isLoading, isAgent, isApproved, isPending, isRejected } = useAgent();
  const router = useRouter();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  // Not an agent - show application prompt
  if (!isAgent) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto text-center">
          <h1 className="text-3xl font-bold mb-4">Become an Agent</h1>
          <p className="text-gray-600 mb-8">
            Join our agent program and earn commission on every sale you make.
          </p>
          <Link
            href="/agent/apply"
            className="inline-block bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition"
          >
            Apply Now
          </Link>
        </div>
      </div>
    );
  }

  // Application pending
  if (isPending) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-yellow-800 mb-2">
              Application Under Review
            </h2>
            <p className="text-yellow-700">
              Your agent application is being reviewed. We'll notify you once it's processed.
            </p>
            {profile.submittedAt && (
              <p className="text-sm text-yellow-600 mt-4">
                Submitted: {new Date(profile.submittedAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Application rejected
  if (isRejected) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-2xl mx-auto">
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h2 className="text-xl font-semibold text-red-800 mb-2">
              Application Rejected
            </h2>
            {profile.rejectionReason && (
              <p className="text-red-700 mb-4">
                Reason: {profile.rejectionReason}
              </p>
            )}
            <Link
              href="/agent/apply"
              className="inline-block bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition"
            >
              Apply Again
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Approved agent - show dashboard
  return (
    <div className="container mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Agent Dashboard</h1>
        <p className="text-gray-600">Welcome back, {profile.type === 'BUSINESS' ? profile.businessName : 'Agent'}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Total Earned</p>
          <p className="text-2xl font-bold text-green-600">
            {agentService.formatCurrency(summary?.totalEarned || 0)}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Total Sales</p>
          <p className="text-2xl font-bold">{summary?.totalSales || 0}</p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">This Month</p>
          <p className="text-2xl font-bold text-blue-600">
            {agentService.formatCurrency(summary?.thisMonth || 0)}
          </p>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <p className="text-sm text-gray-600 mb-1">Commission Rate</p>
          <p className="text-2xl font-bold">{profile.customCommissionRate || 33}%</p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Link href="/agent/commissions" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="font-semibold mb-2">💰 Commission History</h3>
          <p className="text-sm text-gray-600">View all your earnings</p>
        </Link>

        <Link href="/agent/sales" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="font-semibold mb-2">📊 Sales History</h3>
          <p className="text-sm text-gray-600">Track your sales</p>
        </Link>

        <Link href="/agent/analytics" className="bg-white rounded-lg shadow p-6 hover:shadow-lg transition">
          <h3 className="font-semibold mb-2">📈 Analytics</h3>
          <p className="text-sm text-gray-600">View performance insights</p>
        </Link>
      </div>
    </div>
  );
}
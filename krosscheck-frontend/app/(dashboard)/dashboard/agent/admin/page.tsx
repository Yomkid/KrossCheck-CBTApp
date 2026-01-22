// app/(dashboard)/agent/admin/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile } from '@/lib/services/agent.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Clock,
  CheckCircle,
  XCircle,
  TrendingUp,
  DollarSign,
  Award,
  ArrowRight,
  Loader2,
  Activity,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

export default function AgentAdminDashboard() {
  const router = useRouter();
  const { canManageAgents } = useAgent();
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pendingApplications, setPendingApplications] = useState<AgentProfile[]>([]);
  const [topAgents, setTopAgents] = useState<AgentProfile[]>([]);
  const [stats, setStats] = useState({
    totalApplications: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    totalAgents: 0,
    activeAgents: 0,
    totalSales: 0,
    totalCommissions: 0,
  });

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      console.log('Fetching dashboard data...'); // Debug log

      // Fetch pending applications with error handling
      let pending: any = { agents: [], pagination: { total: 0 } };
      try {
        pending = await agentService.getApplications({
          status: 'PENDING',
          limit: 5,
        });
        console.log('Pending applications response:', pending);
      } catch (err: any) {
        console.error('Failed to fetch pending applications:', err);
        console.error('Error response:', err.response?.data);
        // Don't throw - continue with empty data
      }

      // Fetch top agents with error handling
      let top: AgentProfile[] = [];
      try {
        top = await agentService.getTopAgents({ limit: 5, period: 'month' });
        console.log('Top agents response:', top);
      } catch (err: any) {
        console.error('Failed to fetch top agents:', err);
        console.error('Error response:', err.response?.data);
        // Don't throw - continue with empty data
      }

      setPendingApplications(pending.agents || []);
      setTopAgents(top || []);

      // Fetch stats with individual error handling
      const statsData = {
        totalApplications: 0,
        pending: 0,
        approved: 0,
        rejected: 0,
        totalAgents: 0,
        activeAgents: 0,
        totalSales: 0,
        totalCommissions: 0,
      };

      try {
        const [allApps, pendingApps, approvedApps, rejectedApps, allAgents, activeAgents] = 
          await Promise.allSettled([
            agentService.getApplications({ limit: 1 }),
            agentService.getApplications({ status: 'PENDING', limit: 1 }),
            agentService.getApplications({ status: 'APPROVED', limit: 1 }),
            agentService.getApplications({ status: 'REJECTED', limit: 1 }),
            agentService.getAllAgents({ limit: 1 }),
            agentService.getAllAgents({ status: 'APPROVED', limit: 1 }),
          ]);

        console.log('Stats promises results:', {
          allApps,
          pendingApps,
          approvedApps,
          rejectedApps,
          allAgents,
          activeAgents
        });

        statsData.totalApplications = allApps.status === 'fulfilled' 
          ? allApps.value?.pagination?.total || 0 : 0;
        statsData.pending = pendingApps.status === 'fulfilled' 
          ? pendingApps.value?.pagination?.total || 0 : 0;
        statsData.approved = approvedApps.status === 'fulfilled' 
          ? approvedApps.value?.pagination?.total || 0 : 0;
        statsData.rejected = rejectedApps.status === 'fulfilled' 
          ? rejectedApps.value?.pagination?.total || 0 : 0;
        statsData.totalAgents = allAgents.status === 'fulfilled' 
          ? allAgents.value?.pagination?.total || 0 : 0;
        statsData.activeAgents = activeAgents.status === 'fulfilled' 
          ? activeAgents.value?.pagination?.total || 0 : 0;

        // Calculate totals from top agents (note: this is only from top 5)
        statsData.totalSales = top.reduce((sum, agent) => 
          sum + (agent.totalSales || 0), 0);
        statsData.totalCommissions = top.reduce((sum, agent) => 
          sum + (agent.totalCommission || 0), 0);

      } catch (err: any) {
        console.error('Failed to fetch stats:', err);
        console.error('Error response:', err.response?.data);
        // Continue with default values
      }

      setStats(statsData);
      console.log('Final stats:', statsData);

    } catch (err: any) {
      console.error('Dashboard fetch error:', err);
      console.error('Error details:', err.response?.data);
      const errorMessage = err.response?.data?.message || 'Failed to load dashboard data';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // Fetch data regardless of canManageAgents status
    // The access check will happen in the render
    fetchDashboardData();
  }, []);

  // Check permissions after data fetch attempt
  if (canManageAgents === false) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <XCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
            <p className="text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col items-center justify-center min-h-[400px]">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600 mb-4" />
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  // Show error state if data fetch failed
  if (error) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card className="border-red-200 bg-red-50">
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Failed to Load Dashboard</h3>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={fetchDashboardData} variant="outline">
              Try Again
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Agent Management Dashboard</h1>
        <p className="text-gray-600">Overview of all agent activities and applications</p>
      </div>

      {/* Debug Info (Development Only) */}
      {process.env.NODE_ENV === 'development' && (
        <Card className="mb-4 bg-yellow-50 border-yellow-200">
          <CardContent className="pt-6">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              Debug Info (Dev Only)
            </h3>
            <div className="text-xs space-y-1">
              <p>Can Manage Agents: {String(canManageAgents)}</p>
              <p>Pending Apps: {pendingApplications.length}</p>
              <p>Top Agents: {topAgents.length}</p>
              <p>Stats Total Apps: {stats.totalApplications}</p>
              <p>Stats Pending: {stats.pending}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Applications</p>
                <p className="text-2xl font-bold">{stats.totalApplications}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Pending Review</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Active Agents</p>
                <p className="text-2xl font-bold text-green-600">{stats.activeAgents}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Commissions</p>
                <p className="text-2xl font-bold text-green-600">
                  {agentService.formatCurrency(stats.totalCommissions)}
                </p>
              </div>
              <DollarSign className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
          <CardContent className="pt-6">
            <Users className="h-8 w-8 text-blue-600 mb-4" />
            <h3 className="font-semibold mb-2">Review Applications</h3>
            <p className="text-sm text-gray-600 mb-4">
              {stats.pending} applications awaiting review
            </p>
            <Link href="/agent/admin/applications">
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                View Applications
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100 border-green-200">
          <CardContent className="pt-6">
            <Activity className="h-8 w-8 text-green-600 mb-4" />
            <h3 className="font-semibold mb-2">Manage Agents</h3>
            <p className="text-sm text-gray-600 mb-4">
              {stats.activeAgents} active agents to manage
            </p>
            <Link href="/agent/admin/agents">
              <Button className="w-full bg-green-600 hover:bg-green-700">
                View All Agents
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
          <CardContent className="pt-6">
            <Award className="h-8 w-8 text-purple-600 mb-4" />
            <h3 className="font-semibold mb-2">Top Performers</h3>
            <p className="text-sm text-gray-600 mb-4">
              {topAgents.length} top agents this month
            </p>
            <Link href="/agent/admin/agents">
              <Button className="w-full bg-purple-600 hover:bg-purple-700">
                View Rankings
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pending Applications */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Pending Applications
            </CardTitle>
            <Link href="/agent/admin/applications?status=PENDING">
              <Button variant="ghost" size="sm">
                View All
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            {pendingApplications.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No pending applications</p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingApplications.map((app) => (
                  <div 
                    key={app.id} 
                    className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex-1">
                      <p className="font-medium">
                        {app.type === 'BUSINESS' ? app.businessName : app.accountName}
                      </p>
                      <p className="text-sm text-gray-600">{app.phone}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {app.submittedAt && new Date(app.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => router.push(`/agent/admin/applications/${app.id}`)}
                    >
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Performers */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Award className="h-5 w-5" />
              Top Performers
            </CardTitle>
            <Badge>This Month</Badge>
          </CardHeader>
          <CardContent>
            {topAgents.length === 0 ? (
              <div className="text-center py-8">
                <TrendingUp className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No data yet</p>
              </div>
            ) : (
              <div className="space-y-4">
                {topAgents.map((agent, index) => (
                  <div 
                    key={agent.id} 
                    className="flex items-start gap-3 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg"
                  >
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center font-bold text-white">
                      #{index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {agent.type === 'BUSINESS' ? agent.businessName : agent.accountName}
                      </p>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-sm text-gray-600">
                          {agent.totalSales || 0} sales
                        </span>
                        <span className="text-sm font-semibold text-green-600">
                          {agentService.formatCurrency(agent.totalCommission || 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
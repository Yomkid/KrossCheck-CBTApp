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
  Activity
} from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';

export default function AgentAdminDashboard() {
  const router = useRouter();
  const { canManageAgents } = useAgent();
  const [isLoading, setIsLoading] = useState(true);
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

      // Fetch pending applications
      const pending = await agentService.getApplications({
        status: 'PENDING',
        limit: 5,
      });
      setPendingApplications(pending.agents);

      // Fetch top agents
      const top = await agentService.getTopAgents({ limit: 5, period: 'month' });
      setTopAgents(top);

      // Fetch stats
      const [allApps, pendingApps, approvedApps, rejectedApps, allAgents] = await Promise.all([
        agentService.getApplications({ limit: 1 }),
        agentService.getApplications({ status: 'PENDING', limit: 1 }),
        agentService.getApplications({ status: 'APPROVED', limit: 1 }),
        agentService.getApplications({ status: 'REJECTED', limit: 1 }),
        agentService.getAllAgents({ limit: 1 }),
      ]);

      const activeAgents = await agentService.getAllAgents({ status: 'APPROVED', limit: 1 });

      setStats({
        totalApplications: allApps.pagination.total,
        pending: pendingApps.pagination.total,
        approved: approvedApps.pagination.total,
        rejected: rejectedApps.pagination.total,
        totalAgents: allAgents.pagination.total,
        activeAgents: activeAgents.pagination.total,
        totalSales: top.reduce((sum, agent) => sum + agent.totalSales, 0),
        totalCommissions: top.reduce((sum, agent) => sum + agent.totalCommission, 0),
      });
    } catch (err: any) {
      console.error('Failed to fetch dashboard data:', err);
      toast.error('Failed to load dashboard data');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (canManageAgents) {
      fetchDashboardData();
    }
  }, [canManageAgents]);

  if (!canManageAgents) {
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
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-12 w-12 animate-spin text-blue-600" />
        </div>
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
                  <div key={app.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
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
                  <div key={agent.id} className="flex items-start gap-3 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center font-bold text-white">
                      #{index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {agent.type === 'BUSINESS' ? agent.businessName : agent.accountName}
                      </p>
                      <div className="flex items-center gap-4 mt-1">
                        <span className="text-sm text-gray-600">{agent.totalSales} sales</span>
                        <span className="text-sm font-semibold text-green-600">
                          {agentService.formatCurrency(agent.totalCommission)}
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
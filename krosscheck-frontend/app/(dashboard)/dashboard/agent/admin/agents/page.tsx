// app/(dashboard)/agent/admin/agents/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile, AgentStatus } from '@/lib/services/agent.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Search,
  Eye,
  TrendingUp,
  Users,
  DollarSign,
  Award,
  Loader2,
  Download
} from 'lucide-react';
import { toast } from 'sonner';

export default function AllAgentsAdmin() {
  const router = useRouter();
  const { canManageAgents } = useAgent();
  const [agents, setAgents] = useState<AgentProfile[]>([]);
  const [topAgents, setTopAgents] = useState<AgentProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<AgentStatus | 'ALL'>('APPROVED');

  // Stats
  const [stats, setStats] = useState({
    totalAgents: 0,
    activeAgents: 0,
    totalCommissions: 0,
    totalSales: 0,
  });

  const fetchAgents = async () => {
    try {
      setIsLoading(true);
      const data = await agentService.getAllAgents({
        page,
        limit: 20,
        search: searchQuery || undefined,
        status: statusFilter === 'ALL' ? undefined : statusFilter,
      });

      setAgents(data.agents);
      setTotalPages(data.pagination.pages);
      setTotal(data.pagination.total);
    } catch (err: any) {
      console.error('Failed to fetch agents:', err);
      toast.error('Failed to load agents');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTopAgents = async () => {
    try {
      const data = await agentService.getTopAgents({ limit: 5, period: 'month' });
      setTopAgents(data);
    } catch (err) {
      console.error('Failed to fetch top agents:', err);
    }
  };

  const calculateStats = () => {
    const totalCommissions = agents.reduce((sum, agent) => sum + agent.totalCommission, 0);
    const totalSales = agents.reduce((sum, agent) => sum + agent.totalSales, 0);
    const activeAgents = agents.filter(a => a.status === 'APPROVED').length;

    setStats({
      totalAgents: total,
      activeAgents,
      totalCommissions,
      totalSales,
    });
  };

  useEffect(() => {
    if (canManageAgents) {
      fetchAgents();
      fetchTopAgents();
    }
  }, [page, statusFilter, canManageAgents]);

  useEffect(() => {
    calculateStats();
  }, [agents, total]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchAgents();
  };

  const exportAgents = () => {
    // Convert agents data to CSV
    const headers = ['Agent Name', 'Type', 'Bank', 'Account', 'Sales', 'Commission', 'Rate', 'Status'];
    const rows = agents.map(agent => [
      agent.type === 'BUSINESS' ? agent.businessName : agent.accountName,
      agent.type,
      agent.bankName,
      agent.accountNumber,
      agent.totalSales,
      agent.totalCommission,
      `${agent.customCommissionRate || 33}%`,
      agent.status
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agents-export-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success('Agents exported successfully');
  };

  if (!canManageAgents) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <Users className="h-12 w-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Access Denied</h3>
            <p className="text-gray-600">You don't have permission to access this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold mb-2">All Agents</h1>
            <p className="text-gray-600">Manage all approved agents and their performance</p>
          </div>
          <Button onClick={exportAgents} variant="outline">
            <Download className="h-4 w-4 mr-2" />
            Export CSV
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Agents</p>
                <p className="text-2xl font-bold">{stats.totalAgents}</p>
              </div>
              <Users className="h-8 w-8 text-blue-500" />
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
              <TrendingUp className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Sales</p>
                <p className="text-2xl font-bold">{stats.totalSales}</p>
              </div>
              <Award className="h-8 w-8 text-purple-500" />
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

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Agents Table */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>All Agents ({total})</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Search and Filters */}
              <div className="space-y-4 mb-6">
                <form onSubmit={handleSearch} className="flex gap-2">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <Input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by name, email, or account..."
                      className="pl-10"
                    />
                  </div>
                  <Button type="submit">Search</Button>
                </form>

                <div className="flex gap-2 flex-wrap">
                  {(['ALL', 'APPROVED', 'SUSPENDED', 'REVOKED'] as const).map((status) => (
                    <Button
                      key={status}
                      size="sm"
                      variant={statusFilter === status ? 'default' : 'outline'}
                      onClick={() => {
                        setStatusFilter(status);
                        setPage(1);
                      }}
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Table */}
              {isLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
                </div>
              ) : agents.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No agents found</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead className="bg-gray-50 border-b">
                        <tr>
                          <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">
                            Agent
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Sales
                          </th>
                          <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">
                            Commission
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                            Rate
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                            Status
                          </th>
                          <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase">
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200">
                        {agents.map((agent) => (
                          <tr key={agent.id} className="hover:bg-gray-50">
                            <td className="px-4 py-3">
                              <div>
                                <div className="font-medium text-sm">
                                  {agent.type === 'BUSINESS' ? agent.businessName : agent.accountName}
                                </div>
                                <div className="text-xs text-gray-500">{agent.phone}</div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-sm">
                              {agent.totalSales}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold text-green-600 text-sm">
                              {agentService.formatCurrency(agent.totalCommission)}
                            </td>
                            <td className="px-4 py-3 text-center font-semibold text-sm">
                              {agent.customCommissionRate || 33}%
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Badge variant={agent.status === 'APPROVED' ? 'default' : 'secondary'}>
                                {agentService.getStatusText(agent.status)}
                              </Badge>
                            </td>
                            <td className="px-4 py-3 text-center">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => router.push(`/dashboard/agent/admin/applications/${agent.id}`)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Manage
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-6 pt-6 border-t">
                      <div className="text-sm text-gray-600">
                        Page {page} of {totalPages} ({total} total)
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage(p => Math.max(1, p - 1))}
                          disabled={page === 1}
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                          disabled={page === totalPages}
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Top Performers Sidebar */}
        <div>
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="h-5 w-5" />
                Top Performers
              </CardTitle>
              <p className="text-sm text-gray-600">This month's best agents</p>
            </CardHeader>
            <CardContent>
              {topAgents.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No data yet</p>
              ) : (
                <div className="space-y-4">
                  {topAgents.map((agent, index) => (
                    <div key={agent.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center font-bold text-blue-600">
                        #{index + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate">
                          {agent.type === 'BUSINESS' ? agent.businessName : agent.accountName}
                        </p>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-gray-600">{agent.totalSales} sales</span>
                          <span className="text-xs font-semibold text-green-600">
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
    </div>
  );
}
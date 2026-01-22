// app/(dashboard)/agent/admin/applications/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile } from '@/lib/services/agent.service';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertCircle,
  Building2,
  CreditCard,
  Shield,
  User,
  Phone,
  Mail,
  Calendar,
  TrendingUp,
  Percent,
  Loader2,
  Ban,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

export default function AgentApplicationDetail() {
  const router = useRouter();
  const params = useParams();
  const { canManageAgents } = useAgent();
  const [agent, setAgent] = useState<AgentProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  // Form states
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [showRejectionForm, setShowRejectionForm] = useState(false);
  const [customCommissionRate, setCustomCommissionRate] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [notes, setNotes] = useState('');

  const fetchAgentDetails = async () => {
    try {
      setIsLoading(true);
      const data = await agentService.getApplication(params.id as string);
      setAgent(data);
    } catch (err: any) {
      console.error('Failed to fetch agent details:', err);
      toast.error('Failed to load agent details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (canManageAgents && params.id) {
      fetchAgentDetails();
    }
  }, [params.id, canManageAgents]);

  const handleApprove = async () => {
    if (!agent) return;

    setActionLoading(true);
    try {
      await agentService.approveApplication(agent.id, {
        customCommissionRate: customCommissionRate ? parseFloat(customCommissionRate) : undefined,
        notes,
      });

      setShowApprovalForm(false);
      toast.success('Agent approved successfully!');
      fetchAgentDetails();
    } catch (err: any) {
      console.error('Failed to approve agent:', err);
      toast.error(err.response?.data?.message || 'Failed to approve agent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async () => {
    if (!agent || !rejectionReason.trim()) {
      toast.error('Please provide a rejection reason');
      return;
    }

    setActionLoading(true);
    try {
      await agentService.rejectApplication(agent.id, {
        reason: rejectionReason,
        notes,
      });

      setShowRejectionForm(false);
      toast.success('Agent rejected');
      fetchAgentDetails();
    } catch (err: any) {
      console.error('Failed to reject agent:', err);
      toast.error(err.response?.data?.message || 'Failed to reject agent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleSuspend = async () => {
    if (!agent) return;

    const reason = window.prompt('Enter suspension reason:');
    if (!reason) return;

    setActionLoading(true);
    try {
      await agentService.suspendAgent(agent.id, reason);
      toast.success('Agent suspended');
      fetchAgentDetails();
    } catch (err: any) {
      console.error('Failed to suspend agent:', err);
      toast.error(err.response?.data?.message || 'Failed to suspend agent');
    } finally {
      setActionLoading(false);
    }
  };

  const handleReactivate = async () => {
    if (!agent) return;

    setActionLoading(true);
    try {
      await agentService.reactivateAgent(agent.id);
      toast.success('Agent reactivated');
      fetchAgentDetails();
    } catch (err: any) {
      console.error('Failed to reactivate agent:', err);
      toast.error(err.response?.data?.message || 'Failed to reactivate agent');
    } finally {
      setActionLoading(false);
    }
  };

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

  if (!agent) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">Agent Not Found</h3>
            <Button onClick={() => router.back()} className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const config: Record<string, { variant: any; icon: any }> = {
      PENDING: { variant: 'default', icon: AlertCircle },
      APPROVED: { variant: 'default', icon: CheckCircle },
      REJECTED: { variant: 'destructive', icon: XCircle },
      SUSPENDED: { variant: 'secondary', icon: Ban },
    };

    const Icon = config[status]?.icon || AlertCircle;
    return (
      <Badge variant={config[status]?.variant || 'default'} className="flex items-center gap-1 w-fit">
        <Icon className="h-3 w-3" />
        {agentService.getStatusText(agent.status)}
      </Badge>
    );
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      {/* Header */}
      <div className="mb-8">
        <Button
          variant="ghost"
          onClick={() => router.back()}
          className="mb-4"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Applications
        </Button>
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">Agent Application Details</h1>
            <p className="text-gray-600">Review and manage this application</p>
          </div>
          {getStatusBadge(agent.status)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Details */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-gray-600">Agent Type</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <Badge variant={agent.type === 'BUSINESS' ? 'default' : 'secondary'}>
                      {agent.type === 'BUSINESS' ? (
                        <><Building2 className="h-3 w-3 mr-1" /> Business</>
                      ) : (
                        <><User className="h-3 w-3 mr-1" /> Individual</>
                      )}
                    </Badge>
                  </div>
                </div>

                {agent.type === 'BUSINESS' && (
                  <>
                    <div>
                      <Label className="text-gray-600">Business Name</Label>
                      <p className="mt-1 font-medium">{agent.businessName || 'N/A'}</p>
                    </div>
                    <div className="md:col-span-2">
                      <Label className="text-gray-600">Business Address</Label>
                      <p className="mt-1">{agent.businessAddress || 'N/A'}</p>
                    </div>
                  </>
                )}

                <div>
                  <Label className="text-gray-600">Phone Number</Label>
                  <p className="mt-1 font-medium font-mono">{agent.phone || 'N/A'}</p>
                </div>

                <div>
                  <Label className="text-gray-600">Referral Code</Label>
                  <p className="mt-1 font-mono">{agent.referralCode || 'None'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* KYC Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                KYC Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-gray-600">BVN</Label>
                  <p className="mt-1 font-mono font-medium">{agent.bvn || 'N/A'}</p>
                </div>

                <div>
                  <Label className="text-gray-600">ID Type</Label>
                  <p className="mt-1 font-medium">{agent.idType || 'N/A'}</p>
                </div>

                <div>
                  <Label className="text-gray-600">ID Number</Label>
                  <p className="mt-1 font-mono font-medium">{agent.idNumber || 'N/A'}</p>
                </div>

                <div>
                  <Label className="text-gray-600">KYC Status</Label>
                  <Badge 
                    variant={agent.kycStatus === 'VERIFIED' ? 'default' : 'secondary'}
                    className="mt-1"
                  >
                    {agent.kycStatus}
                  </Badge>
                </div>

                <div>
                  <Label className="text-gray-600">KYC Level</Label>
                  <p className="mt-1 font-medium">{agent.kycLevel}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Bank Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Bank Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <Label className="text-gray-600">Bank Name</Label>
                  <p className="mt-1 font-medium">{agent.bankName || 'N/A'}</p>
                </div>

                <div>
                  <Label className="text-gray-600">Account Number</Label>
                  <p className="mt-1 font-mono font-medium">{agent.accountNumber || 'N/A'}</p>
                </div>

                <div className="md:col-span-2">
                  <Label className="text-gray-600">Account Name</Label>
                  <p className="mt-1 font-medium">{agent.accountName || 'N/A'}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rejection/Suspension Reason */}
          {(agent.status === 'REJECTED' || agent.status === 'SUSPENDED') && (
            <Card className="border-red-200 bg-red-50">
              <CardHeader>
                <CardTitle className="text-red-800 flex items-center gap-2">
                  <XCircle className="h-5 w-5" />
                  {agent.status === 'REJECTED' ? 'Rejection' : 'Suspension'} Reason
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-red-700 mb-4">
                  {agent.status === 'REJECTED' ? agent.rejectionReason : agent.suspensionReason}
                </p>
                {agent.status === 'REJECTED' && agent.rejectedAt && (
                  <p className="text-sm text-red-600">
                    Rejected on: {new Date(agent.rejectedAt).toLocaleString()}
                  </p>
                )}
                {agent.status === 'SUSPENDED' && agent.suspendedAt && (
                  <p className="text-sm text-red-600">
                    Suspended on: {new Date(agent.suspendedAt).toLocaleString()}
                  </p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Actions Sidebar */}
        <div className="space-y-6">
          {/* Statistics */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Statistics
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-gray-600">Total Sales</Label>
                <p className="text-2xl font-bold mt-1">{agent.totalSales}</p>
              </div>
              <Separator />
              <div>
                <Label className="text-gray-600">Total Commission</Label>
                <p className="text-2xl font-bold text-green-600 mt-1">
                  {agentService.formatCurrency(agent.totalCommission)}
                </p>
              </div>
              <Separator />
              <div>
                <Label className="text-gray-600">Commission Rate</Label>
                <p className="text-xl font-bold mt-1 flex items-center gap-1">
                  <Percent className="h-4 w-4" />
                  {agent.customCommissionRate || 33}%
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {agent.status === 'PENDING' && (
                <>
                  {!showApprovalForm && !showRejectionForm && (
                    <>
                      <Button
                        onClick={() => setShowApprovalForm(true)}
                        className="w-full bg-green-600 hover:bg-green-700"
                      >
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Approve Application
                      </Button>
                      <Button
                        onClick={() => setShowRejectionForm(true)}
                        variant="destructive"
                        className="w-full"
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Reject Application
                      </Button>
                    </>
                  )}

                  {/* Approval Form */}
                  {showApprovalForm && (
                    <Card className="border-green-200 bg-green-50">
                      <CardContent className="pt-6 space-y-4">
                        <h3 className="font-semibold">Approve Agent</h3>
                        
                        <div>
                          <Label>Custom Commission Rate (%)</Label>
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            step="0.1"
                            value={customCommissionRate}
                            onChange={(e) => setCustomCommissionRate(e.target.value)}
                            placeholder="Leave empty for default (33%)"
                          />
                          <p className="text-xs text-gray-600 mt-1">
                            Default rate is 33% if not specified
                          </p>
                        </div>

                        <div>
                          <Label>Notes (Optional)</Label>
                          <Textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={3}
                            placeholder="Add any notes..."
                          />
                        </div>

                        <div className="flex gap-2">
                          <Button
                            onClick={handleApprove}
                            disabled={actionLoading}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                          >
                            {actionLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <CheckCircle className="h-4 w-4 mr-2" />
                            )}
                            Confirm
                          </Button>
                          <Button
                            onClick={() => setShowApprovalForm(false)}
                            disabled={actionLoading}
                            variant="outline"
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Rejection Form */}
                  {showRejectionForm && (
                    <Card className="border-red-200 bg-red-50">
                      <CardContent className="pt-6 space-y-4">
                        <h3 className="font-semibold">Reject Agent</h3>
                        
                        <div>
                          <Label>Rejection Reason *</Label>
                          <Textarea
                            value={rejectionReason}
                            onChange={(e) => setRejectionReason(e.target.value)}
                            rows={3}
                            required
                            placeholder="Provide a clear reason for rejection..."
                          />
                        </div>

                        <div>
                          <Label>Additional Notes (Optional)</Label>
                          <Textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            rows={2}
                            placeholder="Any additional notes..."
                          />
                        </div>

                        <div className="flex gap-2">
                          <Button
                            onClick={handleReject}
                            disabled={actionLoading || !rejectionReason.trim()}
                            variant="destructive"
                            className="flex-1"
                          >
                            {actionLoading ? (
                              <Loader2 className="h-4 w-4 animate-spin mr-2" />
                            ) : (
                              <XCircle className="h-4 w-4 mr-2" />
                            )}
                            Confirm
                          </Button>
                          <Button
                            onClick={() => setShowRejectionForm(false)}
                            disabled={actionLoading}
                            variant="outline"
                            className="flex-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  )}
                </>
              )}

              {agent.status === 'APPROVED' && (
                <Button
                  onClick={handleSuspend}
                  disabled={actionLoading}
                  variant="destructive"
                  className="w-full"
                >
                  <Ban className="h-4 w-4 mr-2" />
                  Suspend Agent
                </Button>
              )}

              {agent.status === 'SUSPENDED' && (
                <Button
                  onClick={handleReactivate}
                  disabled={actionLoading}
                  className="w-full bg-green-600 hover:bg-green-700"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Reactivate Agent
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Timeline
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {agent.submittedAt && (
                <div>
                  <Label className="text-gray-600">Submitted</Label>
                  <p className="text-sm mt-1">
                    {new Date(agent.submittedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {agent.approvedAt && (
                <div>
                  <Label className="text-gray-600">Approved</Label>
                  <p className="text-sm mt-1">
                    {new Date(agent.approvedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {agent.rejectedAt && (
                <div>
                  <Label className="text-gray-600">Rejected</Label>
                  <p className="text-sm mt-1">
                    {new Date(agent.rejectedAt).toLocaleString()}
                  </p>
                </div>
              )}
              {agent.suspendedAt && (
                <div>
                  <Label className="text-gray-600">Suspended</Label>
                  <p className="text-sm mt-1">
                    {new Date(agent.suspendedAt).toLocaleString()}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
// app/(dashboard)/agent/admin/applications/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
import { agentService, AgentProfile } from '@/lib/services/agent.service';

export default function AgentApplicationDetail() {
    const router = useRouter();
    const params = useParams();
    const { canManageAgents } = useAgent();
    const [agent, setAgent] = useState<AgentProfile | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [actionLoading, setActionLoading] = useState(false);

    // Form states
    const [showApprovalForm, setShowApprovalForm] = useState(false);
    const [showRejectionForm, setShowRejectionForm] = useState(false);
    const [customCommissionRate, setCustomCommissionRate] = useState('');
    const [rejectionReason, setRejectionReason] = useState('');
    const [notes, setNotes] = useState('');

    // useEffect(() => {
    //     if (!canManageAgents) {
    //         router.push('/dashboard');
    //     }
    // }, [canManageAgents, router]);

    const fetchAgentDetails = async () => {
        try {
            setIsLoading(true);
            const data = await agentService.getApplication(params.id as string);
            setAgent(data);
            setError(null);
        } catch (err: any) {
            console.error('Failed to fetch agent details:', err);
            setError('Failed to load agent details');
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
            fetchAgentDetails();
            alert('Agent approved successfully!');
        } catch (err: any) {
            console.error('Failed to approve agent:', err);
            alert(err.response?.data?.message || 'Failed to approve agent');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReject = async () => {
        if (!agent || !rejectionReason.trim()) {
            alert('Please provide a rejection reason');
            return;
        }

        setActionLoading(true);
        try {
            await agentService.rejectApplication(agent.id, {
                reason: rejectionReason,
                notes,
            });

            setShowRejectionForm(false);
            fetchAgentDetails();
            alert('Agent rejected successfully!');
        } catch (err: any) {
            console.error('Failed to reject agent:', err);
            alert(err.response?.data?.message || 'Failed to reject agent');
        } finally {
            setActionLoading(false);
        }
    };

    const handleSuspend = async () => {
        if (!agent) return;

        const reason = prompt('Enter suspension reason:');
        if (!reason) return;

        setActionLoading(true);
        try {
            await agentService.suspendAgent(agent.id, reason);
            fetchAgentDetails();
            alert('Agent suspended successfully!');
        } catch (err: any) {
            console.error('Failed to suspend agent:', err);
            alert(err.response?.data?.message || 'Failed to suspend agent');
        } finally {
            setActionLoading(false);
        }
    };

    const handleReactivate = async () => {
        if (!agent) return;

        setActionLoading(true);
        try {
            await agentService.reactivateAgent(agent.id);
            fetchAgentDetails();
            alert('Agent reactivated successfully!');
        } catch (err: any) {
            console.error('Failed to reactivate agent:', err);
            alert(err.response?.data?.message || 'Failed to reactivate agent');
        } finally {
            setActionLoading(false);
        }
    };

    if (!canManageAgents) {
        return null;
    }

    if (isLoading) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
        );
    }

    if (error || !agent) {
        return (
            <div className="container mx-auto px-4 py-8">
                <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {error || 'Agent not found'}
                </div>
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mb-8">
                <button
                    onClick={() => router.back()}
                    className="text-blue-600 hover:text-blue-800 mb-4"
                >
                    ← Back to Applications
                </button>
                <h1 className="text-3xl font-bold mb-2">Agent Application Details</h1>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Main Details */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Basic Information */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Basic Information</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-600">Type</p>
                                <p className="font-medium">{agent.type}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Status</p>
                                <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${agent.status === 'APPROVED'
                                        ? 'bg-green-100 text-green-800'
                                        : agent.status === 'PENDING'
                                            ? 'bg-yellow-100 text-yellow-800'
                                            : 'bg-red-100 text-red-800'
                                    }`}>
                                    {agentService.getStatusText(agent.status)}
                                </span>
                            </div>
                            {agent.type === 'BUSINESS' && (
                                <>
                                    <div>
                                        <p className="text-sm text-gray-600">Business Name</p>
                                        <p className="font-medium">{agent.businessName}</p>
                                    </div>
                                    <div>
                                        <p className="text-sm text-gray-600">Business Address</p>
                                        <p className="font-medium">{agent.businessAddress}</p>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* KYC Information */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">KYC Information</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-600">BVN</p>
                                <p className="font-medium font-mono">{agent.bvn}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">ID Type</p>
                                <p className="font-medium">{agent.idType}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">ID Number</p>
                                <p className="font-medium font-mono">{agent.idNumber}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">KYC Status</p>
                                <span className={`inline-block px-2 py-1 text-xs font-medium rounded ${agent.kycStatus === 'VERIFIED'
                                        ? 'bg-green-100 text-green-800'
                                        : 'bg-yellow-100 text-yellow-800'
                                    }`}>
                                    {agent.kycStatus}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Bank Information */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Bank Information</h2>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-sm text-gray-600">Bank Name</p>
                                <p className="font-medium">{agent.bankName}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Account Number</p>
                                <p className="font-medium font-mono">{agent.accountNumber}</p>
                            </div>
                            <div className="col-span-2">
                                <p className="text-sm text-gray-600">Account Name</p>
                                <p className="font-medium">{agent.accountName}</p>
                            </div>
                        </div>
                    </div>

                    {/* Rejection/Suspension Reason */}
                    {(agent.status === 'REJECTED' || agent.status === 'SUSPENDED') && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
                            <h2 className="text-xl font-semibold mb-4 text-red-800">
                                {agent.status === 'REJECTED' ? 'Rejection' : 'Suspension'} Reason
                            </h2>
                            <p className="text-red-700">
                                {agent.status === 'REJECTED' ? agent.rejectionReason : agent.suspensionReason}
                            </p>
                            {agent.status === 'REJECTED' && agent.rejectedAt && (
                                <p className="text-sm text-red-600 mt-2">
                                    Rejected on: {new Date(agent.rejectedAt).toLocaleDateString()}
                                </p>
                            )}
                            {agent.status === 'SUSPENDED' && agent.suspendedAt && (
                                <p className="text-sm text-red-600 mt-2">
                                    Suspended on: {new Date(agent.suspendedAt).toLocaleDateString()}
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {/* Actions Sidebar */}
                <div className="space-y-6">
                    {/* Stats */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Statistics</h2>
                        <div className="space-y-3">
                            <div>
                                <p className="text-sm text-gray-600">Total Sales</p>
                                <p className="text-2xl font-bold">{agent.totalSales}</p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Total Commission</p>
                                <p className="text-2xl font-bold text-green-600">
                                    {agentService.formatCurrency(agent.totalCommission)}
                                </p>
                            </div>
                            <div>
                                <p className="text-sm text-gray-600">Commission Rate</p>
                                <p className="text-xl font-bold">{agent.customCommissionRate || 33}%</p>
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Actions</h2>
                        <div className="space-y-3">
                            {agent.status === 'PENDING' && (
                                <>
                                    {!showApprovalForm && !showRejectionForm && (
                                        <>
                                            <button
                                                onClick={() => setShowApprovalForm(true)}
                                                className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition"
                                            >
                                                Approve Application
                                            </button>
                                            <button
                                                onClick={() => setShowRejectionForm(true)}
                                                className="w-full bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition"
                                            >
                                                Reject Application
                                            </button>
                                        </>
                                    )}

                                    {showApprovalForm && (
                                        <div className="border border-green-200 rounded-lg p-4 bg-green-50">
                                            <h3 className="font-semibold mb-3">Approve Agent</h3>
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Custom Commission Rate (%)
                                                    </label>
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max="100"
                                                        step="0.1"
                                                        value={customCommissionRate}
                                                        onChange={(e) => setCustomCommissionRate(e.target.value)}
                                                        placeholder="Leave empty for default (33%)"
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Notes (Optional)
                                                    </label>
                                                    <textarea
                                                        value={notes}
                                                        onChange={(e) => setNotes(e.target.value)}
                                                        rows={2}
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={handleApprove}
                                                        disabled={actionLoading}
                                                        className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:bg-gray-400"
                                                    >
                                                        {actionLoading ? 'Processing...' : 'Confirm'}
                                                    </button>
                                                    <button
                                                        onClick={() => setShowApprovalForm(false)}
                                                        disabled={actionLoading}
                                                        className="flex-1 border px-4 py-2 rounded-lg hover:bg-gray-50 transition"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {showRejectionForm && (
                                        <div className="border border-red-200 rounded-lg p-4 bg-red-50">
                                            <h3 className="font-semibold mb-3">Reject Agent</h3>
                                            <div className="space-y-3">
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Rejection Reason *
                                                    </label>
                                                    <textarea
                                                        value={rejectionReason}
                                                        onChange={(e) => setRejectionReason(e.target.value)}
                                                        rows={3}
                                                        required
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium mb-1">
                                                        Notes (Optional)
                                                    </label>
                                                    <textarea
                                                        value={notes}
                                                        onChange={(e) => setNotes(e.target.value)}
                                                        rows={2}
                                                        className="w-full px-3 py-2 border rounded-lg"
                                                    />
                                                </div>
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={handleReject}
                                                        disabled={actionLoading || !rejectionReason.trim()}
                                                        className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition disabled:bg-gray-400"
                                                    >
                                                        {actionLoading ? 'Processing...' : 'Confirm'}
                                                    </button>
                                                    <button
                                                        onClick={() => setShowRejectionForm(false)}
                                                        disabled={actionLoading}
                                                        className="flex-1 border px-4 py-2 rounded-lg hover:bg-gray-50 transition"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            {agent.status === 'APPROVED' && (
                                <button
                                    onClick={handleSuspend}
                                    disabled={actionLoading}
                                    className="w-full bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition disabled:bg-gray-400"
                                >
                                    Suspend Agent
                                </button>
                            )}

                            {agent.status === 'SUSPENDED' && (
                                <button
                                    onClick={handleReactivate}
                                    disabled={actionLoading}
                                    className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition disabled:bg-gray-400"
                                >
                                    Reactivate Agent
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Timestamps */}
                    <div className="bg-white rounded-lg shadow p-6">
                        <h2 className="text-xl font-semibold mb-4">Timeline</h2>
                        <div className="space-y-2 text-sm">
                            {agent.submittedAt && (
                                <div>
                                    <p className="text-gray-600">Submitted</p>
                                    <p className="font-medium">{new Date(agent.submittedAt).toLocaleString()}</p>
                                </div>
                            )}
                            {agent.approvedAt && (
                                <div>
                                    <p className="text-gray-600">Approved</p>
                                    <p className="font-medium">{new Date(agent.approvedAt).toLocaleString()}</p>
                                </div>
                            )}
                            {agent.rejectedAt && (
                                <div>
                                    <p className="text-gray-600">Rejected</p>
                                    <p className="font-medium">{new Date(agent.rejectedAt).toLocaleString()}</p>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
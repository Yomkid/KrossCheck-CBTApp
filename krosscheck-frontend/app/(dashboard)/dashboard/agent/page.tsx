// app/(dashboard)/agent/page.tsx (FIXED)
'use client';

import { useAgent } from '@/hooks/use-agent';
import { agentService } from '@/lib/services/agent.service';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Percent,
  History,
  BarChart3,
  LineChart,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
  Award,
  Target,
  Users,
  FileText,
  Loader2,
} from 'lucide-react';

export default function AgentDashboard() {
  const router = useRouter();
  const {
    agentProfile,
    isLoading,
    isAgent,
    isApproved,
    isPending,
    isRejected,
    isSuspended,
    isInactive,
    canApplyAsAgent,
    canReapply,
    canPerformOperations,
  } = useAgent();

  const agent = useAgent();
  // TEMPORARY DEBUG - Remove after fixing
  console.log('🐛 [AGENT PAGE] Full state:', {
    isLoading: agent.isLoading,
    isAgent: agent.isAgent,
    isPending: agent.isPending,
    isApproved: agent.isApproved,
    isRejected: agent.isRejected,
    hasProfile: !!agent.agentProfile,
    profileStatus: agent.agentProfile?.status,
    canApplyAsAgent: agent.canApplyAsAgent,
    canPerformOperations: agent.canPerformOperations,
  });

  const [summary, setSummary] = useState<any>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  // Fetch commission summary for approved agents
  useEffect(() => {
    const fetchSummary = async () => {
      if (canPerformOperations) {
        try {
          setSummaryLoading(true);
          const data = await agentService.getCommissionSummary();
          setSummary(data);
        } catch (error) {
          console.error('Failed to fetch summary:', error);
        } finally {
          setSummaryLoading(false);
        }
      }
    };

    fetchSummary();
  }, [canPerformOperations]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4">
        <div className="text-center">
          <Loader2 className="animate-spin h-16 w-16 text-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  // Not an agent - show application prompt
  if (!isAgent && canApplyAsAgent) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 bg-blue-100 rounded-2xl mb-4 sm:mb-6">
              <Award className="w-8 h-8 sm:w-10 sm:h-10 text-blue-600" />
            </div>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-3 sm:mb-4 text-gray-900">
              Become an Agent
            </h1>
            <p className="text-base sm:text-lg lg:text-xl text-gray-600 max-w-2xl mx-auto px-4">
              Join our exclusive agent program and start earning competitive commissions on every sale you make. Unlock unlimited earning potential today.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-8 sm:mb-12">
            <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-100">
              <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4">
                <DollarSign className="w-6 h-6 text-green-600" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-gray-900">High Commissions</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Earn up to 33% commission on every sale with competitive rates that reward your efforts.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-100">
              <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mb-4">
                <LineChart className="w-6 h-6 text-blue-600" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-gray-900">Real-Time Analytics</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Track your performance with detailed analytics and insights to optimize your sales strategy.
              </p>
            </div>

            <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-100 sm:col-span-2 lg:col-span-1">
              <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center mb-4">
                <Target className="w-6 h-6 text-purple-600" />
              </div>
              <h3 className="text-lg font-bold mb-2 text-gray-900">Dedicated Support</h3>
              <p className="text-gray-600 text-sm leading-relaxed">
                Get access to dedicated support and resources to help you succeed in your agent journey.
              </p>
            </div>
          </div>

          <div className="text-center px-4">
            <Link
              href="/dashboard/agent/apply"
              className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-8 sm:px-10 py-3 sm:py-4 rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-lg font-semibold text-base sm:text-lg w-full sm:w-auto"
            >
              Apply Now
              <ArrowRight className="w-5 h-5" />
            </Link>
            <p className="text-xs sm:text-sm text-gray-500 mt-4">
              Application review typically takes 2-3 business days
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Application pending
  if (isPending && agentProfile) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-yellow-200 overflow-hidden">
            <div className="bg-yellow-400 p-6 sm:p-8 text-white">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <Clock className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl sm:text-3xl font-bold mb-1">Application Under Review</h2>
                  <p className="text-yellow-50 text-sm sm:text-base">We're reviewing your application</p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div className="space-y-5 sm:space-y-6">
                <div className="flex items-start gap-3 sm:gap-4">
                  <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                    <AlertCircle className="w-5 h-5 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base sm:text-lg mb-2 text-gray-900">What happens next?</h3>
                    <p className="text-gray-600 text-sm sm:text-base leading-relaxed">
                      Our team is carefully reviewing your agent application. You'll receive an email notification once the review is complete. This process typically takes 2-3 business days.
                    </p>
                  </div>
                </div>

                {agentProfile.submittedAt && (
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-3">
                        <Calendar className="w-5 h-5 text-gray-500 flex-shrink-0" />
                        <div>
                          <p className="text-xs sm:text-sm font-semibold text-gray-700">Submission Date</p>
                          <p className="text-xs sm:text-sm text-gray-600">
                            {new Date(agentProfile.submittedAt).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                      <div className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full text-xs font-semibold">
                        Pending
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200">
                  <h4 className="font-bold mb-3 text-gray-900 text-sm sm:text-base">While you wait:</h4>
                  <ul className="space-y-2.5">
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Check your email regularly for updates</span>
                    </li>
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Prepare your sales materials</span>
                    </li>
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 flex-shrink-0" />
                      <span>Familiarize yourself with our products</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Application rejected
  if (isRejected && agentProfile) {
    const canReapplyNow = canReapply;
    const daysUntilReapply = agentProfile.rejectedAt 
      ? 30 - Math.floor((Date.now() - new Date(agentProfile.rejectedAt).getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-red-200 overflow-hidden">
            <div className="bg-red-500 p-6 sm:p-8 text-white">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <XCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl sm:text-3xl font-bold mb-1">Application Not Approved</h2>
                  <p className="text-red-50 text-sm sm:text-base">We're unable to approve your application at this time</p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div className="space-y-5 sm:space-y-6">
                {agentProfile.rejectionReason && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h3 className="font-bold text-red-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      Reason for Rejection
                    </h3>
                    <p className="text-red-700 leading-relaxed text-sm sm:text-base">
                      {agentProfile.rejectionReason}
                    </p>
                  </div>
                )}

                {canReapplyNow ? (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                    <h3 className="font-bold text-blue-900 mb-2 text-sm sm:text-base">Ready to try again!</h3>
                    <p className="text-blue-700 text-sm leading-relaxed mb-4">
                      You can now submit a new application. Please address the issues mentioned above and provide any additional documentation.
                    </p>
                    <Link
                      href="/dashboard/agent/apply"
                      className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md font-semibold text-sm sm:text-base w-full sm:w-auto"
                    >
                      Submit New Application
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                    <h3 className="font-bold text-yellow-900 mb-2 text-sm sm:text-base flex items-center gap-2">
                      <Clock className="w-5 h-5 flex-shrink-0" />
                      Waiting Period
                    </h3>
                    <p className="text-yellow-700 text-sm leading-relaxed">
                      You can reapply in <strong>{daysUntilReapply} days</strong>. Use this time to address the rejection reasons and prepare a stronger application.
                    </p>
                  </div>
                )}

                <div className="pt-4 border-t border-gray-200">
                  <h4 className="font-bold mb-3 text-gray-900 text-sm sm:text-base">Tips for reapplication:</h4>
                  <ul className="space-y-2.5">
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span>Ensure all required information is complete and accurate</span>
                    </li>
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span>Provide additional documentation if available</span>
                    </li>
                    <li className="flex items-start gap-2 text-sm text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-gray-400 mt-0.5 flex-shrink-0" />
                      <span>Review and address the specific rejection reason above</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Suspended account
  if (isSuspended && agentProfile) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-red-200 overflow-hidden">
            <div className="bg-red-600 p-6 sm:p-8 text-white">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <AlertCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl sm:text-3xl font-bold mb-1">Account Suspended</h2>
                  <p className="text-red-50 text-sm sm:text-base">Your agent account has been suspended</p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div className="space-y-5 sm:space-y-6">
                {agentProfile.suspensionReason && (
                  <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                    <h3 className="font-bold text-red-900 mb-2 flex items-center gap-2 text-sm sm:text-base">
                      <AlertCircle className="w-5 h-5 flex-shrink-0" />
                      Reason for Suspension
                    </h3>
                    <p className="text-red-700 leading-relaxed text-sm sm:text-base">
                      {agentProfile.suspensionReason}
                    </p>
                  </div>
                )}

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <h3 className="font-bold text-blue-900 mb-2 text-sm sm:text-base">Need Help?</h3>
                  <p className="text-blue-700 text-sm leading-relaxed mb-4">
                    Please contact our support team to resolve this issue and discuss reinstating your agent account.
                  </p>
                  <button className="inline-flex items-center justify-center gap-2 bg-blue-600 text-white px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl hover:bg-blue-700 active:bg-blue-800 transition-colors shadow-md font-semibold text-sm sm:text-base w-full sm:w-auto">
                    Contact Support
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Inactive membership
  if (isInactive && agentProfile) {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-8 sm:py-12">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white rounded-2xl shadow-lg border border-yellow-200 overflow-hidden">
            <div className="bg-yellow-500 p-6 sm:p-8 text-white">
              <div className="flex items-start gap-3 sm:gap-4">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-white/20 rounded-2xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <AlertCircle className="w-6 h-6 sm:w-8 sm:h-8" />
                </div>
                <div className="flex-1">
                  <h2 className="text-2xl sm:text-3xl font-bold mb-1">Account Inactive</h2>
                  <p className="text-yellow-50 text-sm sm:text-base">Your membership status is inactive</p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-8">
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <p className="text-yellow-700 text-sm leading-relaxed">
                  Your agent account is currently inactive. Please contact support for assistance.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Approved agent - show dashboard
  if (canPerformOperations && agentProfile) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="px-4 py-6 sm:py-8 max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="mb-6 sm:mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2 text-gray-900">
                  Agent Dashboard
                </h1>
                <p className="text-sm sm:text-base text-gray-600 flex items-center gap-2">
                  <Users className="w-4 h-4 flex-shrink-0" />
                  Welcome back, <span className="font-semibold truncate">{agentProfile.type === 'BUSINESS' ? agentProfile.businessName : 'Agent'}</span>
                </p>
              </div>
              <div className="inline-flex items-center gap-2 bg-white px-4 py-2.5 rounded-xl shadow-sm border border-gray-200 self-start">
                <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-500 flex-shrink-0" />
                <span className="text-xs sm:text-sm font-semibold text-gray-700">Verified Agent</span>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-6 sm:mb-8">
            {/* Total Earned Card */}
            <div className="col-span-2 sm:col-span-1 bg-green-500 rounded-2xl shadow-lg p-5 sm:p-6 text-white">
              <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <DollarSign className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <p className="text-green-50 text-xs sm:text-sm font-medium">Total Earned</p>
              </div>
              <p className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1">
                {summaryLoading ? '...' : agentService.formatCurrency(summary?.totalEarned || 0)}
              </p>
              <p className="text-green-100 text-xs">All-time earnings</p>
            </div>

            {/* Total Sales Card */}
            <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-200">
              <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                </div>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Total Sales</p>
              </div>
              <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-1">
                {summaryLoading ? '...' : (summary?.totalSales || 0)}
              </p>
              <p className="text-gray-500 text-xs">Completed</p>
            </div>

            {/* This Month Card */}
            <div className="bg-blue-600 rounded-2xl shadow-lg p-5 sm:p-6 text-white">
              <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-xl flex items-center justify-center backdrop-blur-sm flex-shrink-0">
                  <Calendar className="w-5 h-5 sm:w-6 sm:h-6" />
                </div>
                <p className="text-blue-50 text-xs sm:text-sm font-medium">This Month</p>
              </div>
              <p className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1">
                {summaryLoading ? '...' : agentService.formatCurrency(summary?.thisMonth || 0)}
              </p>
              <p className="text-blue-100 text-xs">Current month</p>
            </div>

            {/* Commission Rate Card */}
            <div className="bg-white rounded-2xl shadow-md p-5 sm:p-6 border border-gray-200">
              <div className="flex items-center gap-2 sm:gap-3 mb-3 sm:mb-4">
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-purple-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Percent className="w-5 h-5 sm:w-6 sm:h-6 text-purple-600" />
                </div>
                <p className="text-gray-600 text-xs sm:text-sm font-medium">Commission</p>
              </div>
              <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mb-1">
                {agentProfile.customCommissionRate || 33}%
              </p>
              <p className="text-gray-500 text-xs">Per sale</p>
            </div>
          </div>

          {/* Quick Actions Section */}
          <div className="mb-6 sm:mb-8">
            <h2 className="text-xl sm:text-2xl font-bold mb-4 text-gray-900">Quick Actions</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4 lg:gap-6">
              {/* Commission History */}
              <Link
                href="/dashboard/agent/commissions"
                className="group bg-white rounded-2xl shadow-md hover:shadow-xl active:scale-[0.98] transition-all p-5 sm:p-6 border border-gray-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-green-50 rounded-xl flex items-center justify-center group-hover:bg-green-100 transition-colors flex-shrink-0">
                    <DollarSign className="w-6 h-6 sm:w-7 sm:h-7 text-green-600" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all flex-shrink-0" />
                </div>
                <h3 className="font-bold text-base sm:text-lg mb-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                  Commission History
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  View detailed breakdown of all your commission earnings, payment history, and pending payouts.
                </p>
              </Link>

              {/* Sales History */}
              <Link
                href="/dashboard/agent/sales"
                className="group bg-white rounded-2xl shadow-md hover:shadow-xl active:scale-[0.98] transition-all p-5 sm:p-6 border border-gray-200"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-blue-50 rounded-xl flex items-center justify-center group-hover:bg-blue-100 transition-colors flex-shrink-0">
                    <History className="w-6 h-6 sm:w-7 sm:h-7 text-blue-600" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all flex-shrink-0" />
                </div>
                <h3 className="font-bold text-base sm:text-lg mb-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                  Sales History
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Track all your sales transactions, customer details, and order statuses in one place.
                </p>
              </Link>

              {/* Analytics */}
              <Link
                href="/dashboard/agent/analytics"
                className="group bg-white rounded-2xl shadow-md hover:shadow-xl active:scale-[0.98] transition-all p-5 sm:p-6 border border-gray-200 sm:col-span-2 lg:col-span-1"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 sm:w-14 sm:h-14 bg-purple-50 rounded-xl flex items-center justify-center group-hover:bg-purple-100 transition-colors flex-shrink-0">
                    <BarChart3 className="w-6 h-6 sm:w-7 sm:h-7 text-purple-600" />
                  </div>
                  <ArrowRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all flex-shrink-0" />
                </div>
                <h3 className="font-bold text-base sm:text-lg mb-2 text-gray-900 group-hover:text-blue-600 transition-colors">
                  Analytics & Insights
                </h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Explore comprehensive performance metrics, trends, and data-driven insights to optimize your sales.
                </p>
              </Link>
            </div>
          </div>

          {/* Resources Section */}
          <div className="bg-blue-600 rounded-2xl shadow-lg p-5 sm:p-6 lg:p-8 text-white">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 sm:gap-6">
              <div className="flex-1">
                <h2 className="text-xl sm:text-2xl font-bold mb-2 flex items-center gap-2">
                  <Award className="w-5 h-5 sm:w-6 sm:h-6 flex-shrink-0" />
                  <span>Agent Resources</span>
                </h2>
                <p className="text-blue-50 text-sm sm:text-base leading-relaxed">
                  Access training materials, sales guides, and marketing resources to boost your performance and maximize your earnings.
                </p>
              </div>
              <button className="bg-white text-blue-600 px-5 py-2.5 sm:px-6 sm:py-3 rounded-xl font-semibold hover:bg-blue-50 active:bg-blue-100 transition-colors shadow-md text-sm sm:text-base flex items-center gap-2 w-full sm:w-auto justify-center flex-shrink-0">
                <FileText className="w-4 h-4" />
                View Resources
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Fallback - if none of the conditions match
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 px-4">
      <div className="text-center">
        <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-4" />
        <p className="text-gray-600 font-medium">Unable to load agent dashboard</p>
        <p className="text-gray-500 text-sm mt-2">Please try refreshing the page</p>
      </div>
    </div>
  );
}
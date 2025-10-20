// app/sectors/[id]/page.tsx
'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2,
  ArrowLeft,
  Users,
  FileText,
  Calendar,
  Bell,
  BellOff,
  Shield,
  Globe,
  BarChart3,
  Plus,
  Lock,
  CheckCircle2,
  Gem,
  CreditCard,
  Share2,
  Download,
  Flag,
  ChevronRight,
  Play,
  Eye,
  Image as ImageIcon
} from 'lucide-react';
import { Sector } from '@/types/sector';
import { SectorExam } from '@/types/sector-exam';
// import { Activity } from '@/types/activity';
// import { AnalyticsData } from '@/types/analytics';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSectorById } from '@/lib/services/sectors';
import { sectorExamsService } from '@/lib/services/sector-exams.service';
import { activitiesService } from '@/lib/services/activities.service';
import { analyticsService } from '@/lib/services/analytics.service';
import {
  subscriptionService,
  type Plan,
  type AccessCheckResult
} from '@/lib/services/subscriptions';
import { AddExamModal } from './components/add-exam-modal';
import { ExamsList } from './components/exam-list';
import { ActivitiesLog } from './components/activities-log';
import { AnalyticsDashboard } from './components/analytics-dashboard';
import { Activity, AnalyticsData } from '@/types/sector-exams';

export default function SectorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sectorId = params.id as string;

  const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);
  const [sector, setSector] = useState<Sector | null>(null);
  const [sectorExams, setSectorExams] = useState<SectorExam[]>([]);
  const [activities, setActivities] = useState<Activity[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);

  const [loading, setLoading] = useState(true);
  const [examsLoading, setExamsLoading] = useState(false);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const [accessCheck, setAccessCheck] = useState<AccessCheckResult | null>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(false);
  const [freePlan, setFreePlan] = useState<Plan | null>(null);
  const [premiumPlan, setPremiumPlan] = useState<Plan | null>(null);

  const subscribed = accessCheck?.hasAccess || false;

  useEffect(() => {
    fetchSectorData();
  }, [sectorId]);

  const fetchSectorData = async () => {
    try {
      setLoading(true);
      const [sectorData, accessResult, free, premium] = await Promise.all([
        getSectorById(sectorId),
        subscriptionService.checkAccess(sectorId),
        subscriptionService.getFreePlan(),
        subscriptionService.getPremiumPlan()
      ]);

      setSector(sectorData);
      setAccessCheck(accessResult);
      setFreePlan(free);
      setPremiumPlan(premium);

      // Fetch additional data if user has access
      if (accessResult.hasAccess || !sectorData.isRestricted) {
        await Promise.all([
          fetchSectorExams(),
          fetchActivities(),
          fetchAnalytics()
        ]);
      }
    } catch (error) {
      console.error('Failed to fetch sector data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSectorExams = async () => {
    try {
      setExamsLoading(true);
      const exams = await sectorExamsService.getSectorExams(sectorId);
      setSectorExams(exams);
    } catch (error) {
      console.error('Failed to fetch sector exams:', error);
    } finally {
      setExamsLoading(false);
    }
  };

  const fetchActivities = async () => {
    try {
      setActivitiesLoading(true);
      const activitiesData = await activitiesService.getSectorActivities(sectorId);
      setActivities(activitiesData);
    } catch (error) {
      console.error('Failed to fetch activities:', error);
      setActivities(getMockActivities());
    } finally {
      setActivitiesLoading(false);
    }
  };

  const fetchAnalytics = async () => {
    try {
      setAnalyticsLoading(true);
      const analyticsData = await analyticsService.getSectorAnalytics(sectorId);
      setAnalytics(analyticsData);
    } catch (error) {
      console.error('Failed to fetch analytics:', error);
      setAnalytics(getMockAnalytics());
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const getMockActivities = (): Activity[] => {
    return [
      {
        id: '1',
        type: 'exam_added',
        description: 'added a new exam',
        user: { name: 'John Doe', email: 'john@example.com' },
        createdAt: new Date().toISOString(),
        metadata: { examTitle: 'JavaScript Fundamentals' }
      },
      {
        id: '2',
        type: 'subscription',
        description: 'subscribed to the sector',
        user: { name: 'Jane Smith', email: 'jane@example.com' },
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
      },
      {
        id: '3',
        type: 'user_joined',
        description: 'joined the sector',
        user: { name: 'Mike Johnson', email: 'mike@example.com' },
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      }
    ];
  };

  const getMockAnalytics = (): AnalyticsData => {
    return {
      totalSubscribers: sector?.subscriberCount || 45,
      totalExams: sector?.examCount || 8,
      totalAttempts: 145,
      averageScore: 76,
      completionRate: 68,
      recentGrowth: 12,
      performanceData: [
        { examTitle: 'JavaScript Fundamentals', averageScore: 82, completionRate: 75 },
        { examTitle: 'React Advanced', averageScore: 71, completionRate: 62 },
        { examTitle: 'Node.js Basics', averageScore: 79, completionRate: 68 },
      ],
      growthData: [
        { date: 'Jan', subscribers: 35 },
        { date: 'Feb', subscribers: 42 },
        { date: 'Mar', subscribers: 45 },
      ]
    };
  };

  const handleRemoveExam = async (sectorExamId: string) => {
    if (!confirm('Are you sure you want to remove this exam from the sector?')) {
      return;
    }

    try {
      await sectorExamsService.remove(sectorExamId);
      await fetchSectorExams();
      await fetchSectorData();
    } catch (error) {
      console.error('Failed to remove exam:', error);
      alert('Failed to remove exam from sector');
    }
  };

  const handleAddExamSuccess = () => {
    fetchSectorExams();
    fetchSectorData();
  };

  const handleStartExam = (examId: string, attemptId?: string) => {
    if (attemptId) {
      router.push(`/dashboard/exams/${examId}/attempt/${attemptId}`);
    } else {
      // Fallback when no attemptId is provided — navigate to exam details
      router.push(`/dashboard/exams/${examId}`);
    }
  };

  const handlePreviewExam = (examId: string) => {
    router.push(`/dashboard/exams/${examId}/attempts`);
  };

  const handleSubscription = async () => {
    if (subscriptionLoading) return;

    setSubscriptionLoading(true);
    try {
      if (subscribed) {
        alert('Unsubscribe feature coming soon!');
      } else {
        let planToUse: Plan | null = null;

        if (sector?.isPremium) {
          planToUse = premiumPlan;
          if (!planToUse) {
            throw new Error('Premium plan not available');
          }
        } else {
          planToUse = freePlan;
          if (!planToUse) {
            throw new Error('Free plan not available');
          }
        }

        // await subscriptionService.subscribeToSector(
        //   sectorId,
        //   planToUse.id,
        //   {
        //     onPaymentRedirect: (url, reference) => {
        //       console.log('Redirecting to payment:', url);
        //     },
        //     onPaymentSuccess: (result) => {
        //       console.log('Payment successful:', result);
        //       setAccessCheck(prev => prev ? { ...prev, hasAccess: true } : {
        //         hasAccess: true,
        //         reason: 'Subscription activated',
        //         requiresSubscription: false
        //       });
        //       alert('Successfully subscribed to this sector!');
        //       fetchSectorData();
        //     },
        //     onPaymentError: (error) => {
        //       console.error('Payment failed:', error);
        //       alert(`Payment failed: ${error}`);
        //     }
        //   }
        // );

        await subscriptionService.subscribeToSector(
          sectorId,
          planToUse.id,
          'user', // <-- MUST be 'user' or 'org'
          {
            onPaymentRedirect: (url, reference) => {
              console.log('Redirecting to payment:', url);
            },
            onPaymentSuccess: (result) => {
              console.log('Payment successful:', result);
              setAccessCheck(prev => prev ? { ...prev, hasAccess: true } : {
                hasAccess: true,
                reason: 'Subscription activated',
                requiresSubscription: false
              });
              alert('Successfully subscribed to this sector!');
              fetchSectorData();
            },
            onPaymentError: (error) => {
              console.error('Payment failed:', error);
              alert(`Payment failed: ${error}`);
            }
          }
        );


      }
    } catch (error) {
      console.error('Subscription action failed:', error);
      alert(error instanceof Error ? error.message : 'Subscription failed. Please try again.');
    } finally {
      setSubscriptionLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getTypeColor = (type: string) => {
    const colors = {
      'Technology': 'bg-blue-100 text-blue-800',
      'Finance': 'bg-green-100 text-green-800',
      'Healthcare': 'bg-red-100 text-red-800',
      'Education': 'bg-purple-100 text-purple-800',
      'Manufacturing': 'bg-orange-100 text-orange-800',
      'default': 'bg-gray-100 text-gray-800'
    };
    return colors[type as keyof typeof colors] || colors.default;
  };

  const getSectorImage = () => {
    if (sector?.imageUrl) {
      return (
        <img
          src={sector.imageUrl}
          alt={sector.name}
          className="w-16 h-16 object-cover rounded-xl border-2 border-white shadow-sm"
        />
      );
    }

    // Fallback gradient based on subscription status
    const gradientClass = subscribed
      ? 'from-green-500 to-emerald-600'
      : sector?.isPremium
        ? 'from-purple-500 to-indigo-600'
        : 'from-blue-500 to-cyan-600';

    return (
      <div className={`w-16 h-16 rounded-xl bg-gradient-to-br ${gradientClass} flex items-center justify-center shadow-sm`}>
        <Building2 className="h-8 w-8 text-white" />
      </div>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="w-full px-4 py-4">
          <div className="animate-pulse">
            {/* Header Skeleton */}
            <div className="flex items-center gap-3 mb-4">
              <div className="h-6 bg-gray-200 rounded w-24"></div>
            </div>
            <div className="bg-white rounded-2xl shadow-sm p-4 mb-4">
              <div className="flex gap-3">
                <div className="w-16 h-16 bg-gray-200 rounded-xl"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                  <div className="h-4 bg-gray-200 rounded w-full"></div>
                  <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                </div>
              </div>
            </div>
            {/* Tabs Skeleton */}
            <div className="h-12 bg-gray-200 rounded-xl mb-4"></div>
            {/* Content Skeleton */}
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-20 bg-gray-200 rounded-xl"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!sector) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <Card className="w-full max-w-md border-0 shadow-lg">
          <CardContent className="p-8 text-center">
            <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">Sector Not Found</h2>
            <p className="text-gray-600 mb-6 text-sm">
              The sector you're looking for doesn't exist or you don't have access to it.
            </p>
            <Button
              onClick={() => router.push('/dashboard/sectors')}
              className="w-full"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back to Sectors
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header - Mobile Optimized */}
      <div className="bg-white border-b sticky top-0 z-40">
        <div className="w-full px-4 py-3">
          <div className="flex items-center gap-3 mb-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.push('/dashboard')}
              className="h-10 w-10 rounded-xl border"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>

            {/* Sector Image */}
            <div className="flex-shrink-0">
              {getSectorImage()}
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-lg font-bold text-gray-900 truncate">
                {sector.name}
              </h1>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className={getTypeColor(sector.type)}>
                  {sector.type}
                </Badge>
                <p className="text-sm text-gray-500">
                  {sector.subscriberCount || 0} subscribers
                </p>
              </div>
            </div>
          </div>

          {/* Quick Stats */}
          <div className="flex items-center justify-between bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-3 mb-4">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{sector.examCount || 0}</div>
              <div className="text-xs text-gray-600">Exams</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{sector.subscriberCount || 0}</div>
              <div className="text-xs text-gray-600">Students</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">
                {analytics?.averageScore || 0}%
              </div>
              <div className="text-xs text-gray-600">Avg Score</div>
            </div>
          </div>

          {/* Subscription Button */}
          <Button
            onClick={handleSubscription}
            disabled={subscriptionLoading || (sector.isRestricted && !subscribed)}
            size="lg"
            className={`w-full rounded-xl font-semibold ${subscribed
                ? 'bg-green-500 hover:bg-green-600 text-white'
                : sector.isPremium
                  ? 'bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white'
                  : 'bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white'
              }`}
          >
            {subscriptionLoading ? (
              <div className="flex items-center gap-2">
                <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                Processing...
              </div>
            ) : subscribed ? (
              <>
                <CheckCircle2 className="h-5 w-5 mr-2" />
                Subscribed
              </>
            ) : (
              <>
                <CreditCard className="h-5 w-5 mr-2" />
                {sector.isRestricted ? 'Request Access' : 'Subscribe Now'}
                {sector.isPremium && premiumPlan && (
                  <span className="ml-1">• ₦{(Number(premiumPlan.price)).toLocaleString()}</span>
                )}
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Main Content */}
      <div className="w-full px-4 py-4">
        <Tabs defaultValue="overview" className="space-y-4">
          {/* Mobile-Optimized Tabs */}
          <TabsList className="w-full grid grid-cols-3 rounded-2xl bg-white p-1 shadow-sm">
            <TabsTrigger
              value="overview"
              className="flex items-center gap-1.5 rounded-xl text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger
              value="exams"
              className="flex items-center gap-1.5 rounded-xl text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
            >
              <FileText className="h-4 w-4" />
              Exams
            </TabsTrigger>
            <TabsTrigger
              value="analytics"
              className="flex items-center gap-1.5 rounded-xl text-xs data-[state=active]:bg-blue-500 data-[state=active]:text-white"
            >
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            {/* Sector Info Card */}
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardContent className="p-4">
                <h3 className="font-semibold text-gray-900 mb-3">About this Sector</h3>
                <p className="text-sm text-gray-600 leading-relaxed mb-4">
                  {sector.description || 'No description available.'}
                </p>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-gray-500">Type</div>
                    <div className="font-medium text-gray-900">{sector.type}</div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-gray-500">Status</div>
                    <Badge variant={sector.isActive ? "default" : "secondary"} className="mt-1">
                      {sector.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-gray-500">Access</div>
                    <div className="font-medium text-gray-900">
                      {sector.isRestricted ? 'Restricted' : 'Public'}
                    </div>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-gray-500">Created</div>
                    <div className="font-medium text-gray-900 text-xs">
                      {formatDate(sector.createdAt ?? '')}
                    </div>
                  </div>
                </div>

                {sector.isRestricted && !subscribed && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 mt-4">
                    <div className="flex items-start gap-2">
                      <Lock className="h-4 w-4 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <h4 className="text-amber-800 font-medium text-sm">Restricted Access</h4>
                        <p className="text-amber-700 text-xs">
                          Subscribe to access all exams and features in this sector.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Activity */}
            {/* <Card className="border-0 shadow-sm rounded-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Recent Activity</span>
                  <ChevronRight className="h-4 w-4 text-gray-400" />
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {activitiesLoading ? (
                  <div className="space-y-3 p-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="flex gap-3 animate-pulse">
                        <div className="w-8 h-8 rounded-full bg-gray-200"></div>
                        <div className="flex-1 space-y-2">
                          <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                          <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ActivitiesLog activities={activities.slice(0, 3)} />
                )}
              </CardContent>
            </Card> */}

            {/* Quick Actions */}
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start h-12 rounded-xl" disabled={!subscribed}>
                  <Share2 className="h-4 w-4 mr-3" />
                  Share Sector
                </Button>
                <Button variant="outline" className="w-full justify-start h-12 rounded-xl" disabled={!subscribed}>
                  <Download className="h-4 w-4 mr-3" />
                  Export Data
                </Button>
                <Button variant="outline" className="w-full justify-start h-12 rounded-xl text-red-600 hover:text-red-700">
                  <Flag className="h-4 w-4 mr-3" />
                  Report Issue
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Exams Tab */}
          <TabsContent value="exams">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center justify-between">
                  <span>Available Exams ({sectorExams.length})</span>
                  {subscribed && (
                    <Button
                      size="sm"
                      onClick={() => setIsAddExamModalOpen(true)}
                      className="rounded-lg"
                    >
                      <Plus className="h-4 w-4 mr-1" />
                      Add
                    </Button>
                  )}
                  
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {sector.isRestricted && !subscribed ? (
                  <div className="text-center py-8 px-4">
                    <Lock className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Exams Locked</h3>
                    <p className="text-gray-600 text-sm mb-4">
                      Subscribe to access all exams in this sector.
                    </p>
                    <Button onClick={handleSubscription} size="sm">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Subscribe to Access
                    </Button>
                  </div>
                ) : examsLoading ? (
                  <div className="space-y-3 p-4">
                    {[...Array(3)].map((_, i) => (
                      <div key={i} className="bg-gray-50 rounded-xl p-4 animate-pulse">
                        <div className="h-5 bg-gray-200 rounded w-3/4 mb-2"></div>
                        <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ExamsList
                    exams={sectorExams}
                    onRemoveExam={handleRemoveExam}
                    onStartExam={handleStartExam}
                    onPreviewExam={handlePreviewExam}
                    canManage={subscribed}
                  />
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics">
            <Card className="border-0 shadow-sm rounded-2xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-base">Performance Analytics</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {!subscribed ? (
                  <div className="text-center py-8 px-4">
                    <BarChart3 className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <h3 className="text-base font-semibold text-gray-900 mb-2">Analytics Locked</h3>
                    <p className="text-gray-600 text-sm mb-4">
                      Subscribe to access detailed analytics and insights.
                    </p>
                    <Button onClick={handleSubscription} size="sm">
                      <CreditCard className="h-4 w-4 mr-2" />
                      Subscribe to Access
                    </Button>
                  </div>
                ) : analyticsLoading ? (
                  <div className="space-y-4 p-4">
                    <div className="grid grid-cols-2 gap-3">
                      {[...Array(4)].map((_, i) => (
                        <div key={i} className="bg-gray-50 rounded-xl p-3 animate-pulse">
                          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                          <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : analytics ? (
                  <AnalyticsDashboard data={analytics} />
                ) : (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    No analytics data available
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Add Exam Modal */}
      {sector && (
        <AddExamModal
          sectorId={sectorId}
          sectorName={sector.name}
          isOpen={isAddExamModalOpen}
          onClose={() => setIsAddExamModalOpen(false)}
          onSuccess={handleAddExamSuccess}
        />
      )}
    </div>
  );
}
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
  Flag
} from 'lucide-react';
import { Sector } from '@/types/sector';
import { SectorExam } from '@/types/sector-exam';
import { Activity } from '@/types/activity';
import { AnalyticsData } from '@/types/analytics';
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
      // Use mock data if API is not implemented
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
      // Use mock data if API is not implemented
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
      await fetchSectorData(); // Refresh counts
    } catch (error) {
      console.error('Failed to remove exam:', error);
      alert('Failed to remove exam from sector');
    }
  };

  const handleAddExamSuccess = () => {
    fetchSectorExams();
    fetchSectorData();
  };

  const handleStartExam = (examId: string, attemptId: string) => {
    router.push(`/exams/${examId}/attempt/${attemptId}`);
  };

  const handlePreviewExam = (examId: string, ) => {
    router.push(`/exams/${examId}/attempts`);
  };

  const handleSubscription = async () => {
    if (subscriptionLoading) return;

    setSubscriptionLoading(true);
    try {
      if (subscribed) {
        // TODO: Implement unsubscribe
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

        await subscriptionService.subscribeToSector(
          sectorId,
          planToUse.id,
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
              fetchSectorData(); // Refresh all data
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-6xl mx-auto">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-32 mb-6"></div>
            <div className="bg-white rounded-lg shadow-sm p-6 mb-6">
              <div className="h-8 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
              <div className="h-4 bg-gray-200 rounded w-2/3"></div>
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <div className="h-64 bg-gray-200 rounded"></div>
              </div>
              <div className="space-y-6">
                <div className="h-32 bg-gray-200 rounded"></div>
                <div className="h-48 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!sector) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <Card>
            <CardContent className="p-12 text-center">
              <Building2 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Sector Not Found</h2>
              <p className="text-gray-600 mb-6">
                The sector you're looking for doesn't exist or you don't have access to it.
              </p>
              <Button onClick={() => router.push('/sectors')}>
                <ArrowLeft className="h-4 w-4 mr-2" />
                Back to Sectors
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header Section */}
      <div className="bg-white border-b">
        <div className="max-w-6xl mx-auto px-6 py-6">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard/sectors')}
            className="mb-4 flex items-center gap-2 text-gray-600 hover:text-gray-900"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Sectors
          </Button>

          <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6">
            <div className="flex items-start gap-4 flex-1">
              <div className={`rounded-lg ${subscribed ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                }`}>
                {sector.imageUrl ? (
                  <img
                    src={sector.imageUrl}
                    alt={sector.name}
                    className="h-20 w-20 object-cover rounded"
                  />
                ) : (
                  <Building2 className="p-2 rounded h-20 w-20" />
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2 flex-wrap">
                  <h1 className="text-3xl font-bold text-gray-900">{sector.name}</h1>
                  <Badge className={getTypeColor(sector.type)}>
                    {sector.type}
                  </Badge>
                  {sector.isPremium && (
                    <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                      <Gem className="h-3 w-3 mr-1 fill-amber-400" />
                      Premium
                    </Badge>
                  )}
                  {subscribed && (
                    <Badge variant="default" className="bg-green-500 text-white">
                      <CheckCircle2 className="h-3 w-3 mr-1" />
                      Subscribed
                    </Badge>
                  )}
                </div>
                <p className="text-gray-600 text-lg mb-4">{sector.description}</p>

                <div className="flex items-center gap-6 text-sm text-gray-500">
                  <div className="flex items-center gap-1">
                    <Users className="h-4 w-4" />
                    <span>{sector.subscriberCount || 0} subscribers</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <FileText className="h-4 w-4" />
                    <span>{sector.examCount || 0} exams</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    <span>Created {formatDate(sector.createdAt ?? '')}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {sector.isRestricted ? (
                      <Shield className="h-4 w-4 text-amber-500" />
                    ) : (
                      <Globe className="h-4 w-4 text-green-500" />
                    )}
                    <span>{sector.isRestricted ? 'Restricted Access' : 'Public Access'}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3 min-w-[200px]">
              <Button
                onClick={handleSubscription}
                disabled={subscriptionLoading || (sector.isRestricted && !subscribed)}
                variant={subscribed ? "outline" : "default"}
                className={`${subscribed
                  ? 'border-green-200 text-green-700 hover:bg-green-50'
                  : sector.isPremium
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                  }`}
              >
                {subscriptionLoading ? (
                  <div className="flex items-center gap-2">
                    <div className="h-4 w-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    Processing...
                  </div>
                ) : subscribed ? (
                  <>
                    <BellOff className="h-4 w-4 mr-2" />
                    Unsubscribe
                  </>
                ) : (
                  <>
                    <CreditCard className="h-4 w-4 mr-2" />
                    {sector.isRestricted ? 'Request Access' : 'Subscribe'}
                  </>
                )}
              </Button>

              {subscribed && (
                <Button 
                  onClick={() => setIsAddExamModalOpen(true)} 
                  variant="outline" 
                  className="flex items-center gap-2"
                >
                  <Plus className="h-4 w-4" />
                  Add Exam
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-6">
        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList>
            <TabsTrigger value="overview" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Overview
            </TabsTrigger>
            <TabsTrigger value="exams" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Exams ({sectorExams.length})
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analytics
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Main Content */}
              <div className="lg:col-span-2 space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      Sector Details
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-sm font-medium text-gray-500">Sector Code</label>
                        <p className="text-lg font-mono font-semibold">{sector.code}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Status</label>
                        <div className="flex items-center gap-2">
                          <Badge variant={sector.isActive ? "default" : "secondary"}>
                            {sector.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </div>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Organization</label>
                        <p className="text-lg font-semibold">{sector.orgId?.name || 'N/A'}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">Created By</label>
                        <p className="text-lg font-semibold">{sector.createdBy?.name || 'System'}</p>
                      </div>
                    </div>

                    {sector.isRestricted && !subscribed && (
                      <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                        <div className="flex items-center">
                          <Lock className="h-5 w-5 text-amber-500 mr-3" />
                          <div>
                            <h3 className="text-amber-800 font-medium">Restricted Access</h3>
                            <p className="text-amber-700 text-sm">
                              Subscribe to this sector to access all exams and features.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Recent Activity */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {activitiesLoading ? (
                      <div className="space-y-4">
                        {[...Array(3)].map((_, i) => (
                          <div key={i} className="flex gap-4 animate-pulse">
                            <div className="w-8 h-8 rounded-full bg-gray-200"></div>
                            <div className="flex-1 space-y-2">
                              <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                              <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <ActivitiesLog activities={activities} />
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Sidebar */}
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Access Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Your Status</span>
                      <Badge variant={subscribed ? "default" : "secondary"}>
                        {subscribed ? 'Subscribed' : 'Not Subscribed'}
                      </Badge>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm text-gray-600">Access Level</span>
                      <Badge variant={sector.isRestricted ? "secondary" : "default"}>
                        {sector.isRestricted ? 'Restricted' : 'Public'}
                      </Badge>
                    </div>
                    {sector.isPremium && (
                      <div className="flex justify-between items-center">
                        <span className="text-sm text-gray-600">Tier</span>
                        <Badge className="bg-amber-100 text-amber-800">
                          Premium
                        </Badge>
                      </div>
                    )}
                    {accessCheck?.reason && (
                      <div className="pt-2 border-t">
                        <span className="text-xs text-gray-500">{accessCheck.reason}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button variant="outline" className="w-full justify-start" disabled={!subscribed}>
                      <Share2 className="h-4 w-4 mr-2" />
                      Share Sector
                    </Button>
                    <Button variant="outline" className="w-full justify-start" disabled={!subscribed}>
                      <Download className="h-4 w-4 mr-2" />
                      Export Data
                    </Button>
                    <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700">
                      <Flag className="h-4 w-4 mr-2" />
                      Report Issue
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="exams">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>Exams in this Sector ({sectorExams.length})</span>
                  {subscribed && (
                    <Button onClick={() => setIsAddExamModalOpen(true)}>
                      <Plus className="h-4 w-4 mr-2" />
                      Add Exam
                    </Button>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                {sector.isRestricted && !subscribed ? (
                  <div className="text-center py-12">
                    <Lock className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Restricted Access</h3>
                    <p className="text-gray-600 mb-6">
                      Subscribe to this sector to view and access exams.
                    </p>
                    <Button onClick={handleSubscription}>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Subscribe to Access
                    </Button>
                  </div>
                ) : examsLoading ? (
                  <div className="space-y-4">
                    {[...Array(3)].map((_, i) => (
                      <Card key={i} className="animate-pulse">
                        <CardContent className="p-6">
                          <div className="h-6 bg-gray-200 rounded w-3/4 mb-4"></div>
                          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                        </CardContent>
                      </Card>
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

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle>Analytics Dashboard</CardTitle>
              </CardHeader>
              <CardContent>
                {!subscribed ? (
                  <div className="text-center py-12">
                    <BarChart3 className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">Analytics Locked</h3>
                    <p className="text-gray-600 mb-6">
                      Subscribe to this sector to access detailed analytics and performance insights.
                    </p>
                    <Button onClick={handleSubscription}>
                      <CreditCard className="h-4 w-4 mr-2" />
                      Subscribe to Access Analytics
                    </Button>
                  </div>
                ) : analyticsLoading ? (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      {[...Array(4)].map((_, i) => (
                        <Card key={i} className="animate-pulse">
                          <CardContent className="p-6">
                            <div className="h-4 bg-gray-200 rounded w-1/2 mb-2"></div>
                            <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                ) : analytics ? (
                  <AnalyticsDashboard data={analytics} />
                ) : (
                  <div className="text-center py-12 text-gray-500">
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
'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import {
  Building2,
  ArrowLeft,
  Users,
  FileText,
  Calendar,
  Star,
  Bell,
  BellOff,
  Edit,
  Shield,
  Globe,
  BarChart3,
  Plus,
  Lock,
  CheckCircle2,
  Gem,
  CreditCard
} from 'lucide-react';
import { Sector } from '@/types/sector';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getSectorById } from '@/lib/services/sectors';
import {
  subscriptionService,
  type Plan,
  type AccessCheckResult
} from '@/lib/services/subscriptions';
import { AddExamModal } from '../sector-exam/components/add-exam-modal';


export default function SectorDetailPage() {
  const params = useParams();
  const router = useRouter();
  const sectorId = params.id as string;
  const [isAddExamModalOpen, setIsAddExamModalOpen] = useState(false);

  const [sector, setSector] = useState<Sector | null>(null);
  const [loading, setLoading] = useState(true);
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
    } catch (error) {
      console.error('Failed to fetch sector data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubscription = async () => {
    if (subscriptionLoading) return;

    setSubscriptionLoading(true);
    try {
      if (subscribed) {
        // TODO: Implement unsubscribe
        alert('Unsubscribe feature coming soon!');
      } else {
        // Determine which plan to use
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
            },
            onPaymentError: (error) => {
              console.error('Payment failed:', error);
              alert(`Payment failed: ${error}`);
            }
          }
        );

        // Refresh data to get updated subscriber count
        await fetchSectorData();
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

  const handleAddExamSuccess = () => {
    // Refresh sector data to update exam count
    fetchSectorData();
    // You can add a toast notification here
    console.log('Exam added successfully!');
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
            onClick={() => router.push('/sectors')}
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

              {/* Add Exam Button - Show only if user has permission and is subscribed */}
              {subscribed && (
                <Button onClick={() => setIsAddExamModalOpen(true)} variant="outline" className="flex items-center gap-2">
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
              Exams ({sector.examCount || 0})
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

                {/* Recent Activity Placeholder */}
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-gray-500 text-sm">No recent activity to display.</p>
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
                      Share Sector
                    </Button>
                    <Button variant="outline" className="w-full justify-start" disabled={!subscribed}>
                      Export Data
                    </Button>
                    <Button variant="outline" className="w-full justify-start text-red-600 hover:text-red-700">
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
                  <span>Exams in this Sector</span>
                  {subscribed && (
                    <Button>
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
                ) : (
                  <div className="text-center py-12">
                    <FileText className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">No Exams Yet</h3>
                    <p className="text-gray-600 mb-6">
                      There are no exams available in this sector yet.
                    </p>
                    {subscribed && (
                      <Button>
                        <Plus className="h-4 w-4 mr-2" />
                        Create First Exam
                      </Button>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="analytics">
            <Card>
              <CardHeader>
                <CardTitle>Analytics</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-500 text-sm">Analytics data will be available soon.</p>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      {
        sector && (
          <AddExamModal
            sectorId={sectorId}
            sectorName={sector.name}
            isOpen={isAddExamModalOpen}
            onClose={() => setIsAddExamModalOpen(false)}
            onSuccess={handleAddExamSuccess}
          />
        )
      }
    </div>

  );


}
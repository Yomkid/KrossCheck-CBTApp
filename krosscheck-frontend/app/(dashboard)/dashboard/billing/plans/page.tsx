// src/app/dashboard/billing/plans/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, CheckCircle2, Star, Building2, User, Crown } from 'lucide-react';
import { billingService, Plan, Subscription } from '@/lib/services/billing.service';
import { useRequirePhone } from '@/hooks/useRequirePhone';
import { PhoneCollectionModal } from '@/components/PhoneCollectionModal';

export default function PlansPage() {
  const { user, org: activeOrg } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [plans, setPlans] = useState<Plan[]>([]);
  const [currentSubscriptions, setCurrentSubscriptions] = useState<{
    userSubscriptions: Subscription[];
    orgSubscriptions: Subscription[];
  }>({ userSubscriptions: [], orgSubscriptions: [] });
  const [selectedPlanType, setSelectedPlanType] = useState<'personal' | 'organization'>('personal');
  const { requirePhone, showModal, setShowModal, handlePhoneSaved, isLoading: phoneLoading } = useRequirePhone();

  useEffect(() => {
    loadPlans();
  }, [activeOrg?.id]);

  const loadPlans = async () => {
    try {
      setLoading(true);
      setError('');

      const [plansData, subscriptionsData] = await Promise.all([
        billingService.getPlans(),
        billingService.getSubscriptions()
      ]);

      setPlans(plansData);
      setCurrentSubscriptions(subscriptionsData);

    } catch (err: any) {
      console.error('Error loading plans:', err);
      setError(err.response?.data?.message || 'Failed to load plans');
    } finally {
      setLoading(false);
    }
  };

  const isCurrentPlan = (planId: string, type: 'personal' | 'organization') => {
    const subscriptions = type === 'personal'
      ? currentSubscriptions.userSubscriptions
      : currentSubscriptions.orgSubscriptions;

    return subscriptions.some(sub => sub.planId === planId && sub.status === 'ACTIVE');
  };

  const handleSubscribe = async (planId: string) => {
    // 🔒 Check phone first
    if (!requirePhone()) {
      return; // Modal will show
    }
    try {
      setError('');

      const subscriptionData: {
        planId: string;
        sectorId?: string;
        subscriptionType?: 'user' | 'org';
      } = {
        planId,
        subscriptionType: selectedPlanType === 'personal' ? 'user' : 'org',
        ...(selectedPlanType === 'organization' && activeOrg?.id ? { sectorId: activeOrg.id } : {}),
      };

      const result = await billingService.createSubscription(subscriptionData);

      // If payment is required, redirect to payment page
      if (result.paymentRequired) {
        // You might want to redirect to a payment page or show a payment modal
        console.log('Payment required for subscription:', result);
        alert('Redirecting to payment page...');
      } else {
        // Subscription created successfully
        alert('Subscription created successfully!');
        await loadPlans(); // Reload to reflect changes
      }

    } catch (err: any) {
      console.error('Error creating subscription:', err);
      setError(err.response?.data?.message || 'Failed to create subscription');
    }
  };

  const getPlanIcon = (planCode: string) => {
    const iconConfig = {
      BASIC: User,
      PRO: Star,
      PREMIUM: Crown,
      ENTERPRISE: Building2,
    };

    return iconConfig[planCode as keyof typeof iconConfig] || User;
  };

  const getPlanColor = (planCode: string) => {
    const colorConfig = {
      BASIC: 'text-gray-600 bg-gray-100',
      PRO: 'text-blue-600 bg-blue-100',
      PREMIUM: 'text-purple-600 bg-purple-100',
      ENTERPRISE: 'text-orange-600 bg-orange-100',
    };

    return colorConfig[planCode as keyof typeof colorConfig] || 'text-gray-600 bg-gray-100';
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
        </div>
      </div>
    );
  }

  const filteredPlans = plans.filter(plan => plan.isActive);

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-gray-900">Choose Your Plan</h1>
        <p className="text-xl text-gray-600 max-w-2xl mx-auto">
          Select the perfect plan for your needs. Start with a free trial and upgrade when you're ready.
        </p>
      </div>

      {error && (
        <Alert variant="destructive" className="max-w-2xl mx-auto">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Plan Type Selector */}
      <div className="flex justify-center">
        <Tabs
          value={selectedPlanType}
          onValueChange={(value) => setSelectedPlanType(value as 'personal' | 'organization')}
          className="w-full max-w-md"
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="personal" className="flex items-center gap-2">
              <User className="h-4 w-4" />
              Personal
            </TabsTrigger>
            <TabsTrigger
              value="organization"
              className="flex items-center gap-2"
              disabled={!activeOrg}
            >
              <Building2 className="h-4 w-4" />
              Organization
              {!activeOrg && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  Select Org
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {!activeOrg && selectedPlanType === 'organization' && (
        <Alert className="max-w-2xl mx-auto">
          <AlertDescription>
            Please select an organization from the top navigation to view organization plans.
          </AlertDescription>
        </Alert>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 max-w-7xl mx-auto">
        {filteredPlans.map((plan) => {
          const Icon = getPlanIcon(plan.code);
          const isCurrent = isCurrentPlan(plan.id, selectedPlanType);

          return (
            <Card
              key={plan.id}
              className={`relative transition-all hover:scale-105 hover:shadow-xl ${isCurrent ? 'ring-2 ring-blue-500' : ''
                } ${plan.code === 'PREMIUM' ? 'border-blue-300 shadow-lg' : ''
                }`}
            >
              {isCurrent && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge variant="default" className="px-3 py-1">
                    Current Plan
                  </Badge>
                </div>
              )}

              {plan.code === 'PREMIUM' && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <Badge variant="secondary" className="px-3 py-1 bg-yellow-100 text-yellow-800">
                    <Star className="h-3 w-3 mr-1" />
                    Popular
                  </Badge>
                </div>
              )}

              <CardHeader className="text-center pb-4">
                <div className={`w-12 h-12 rounded-lg flex items-center justify-center mx-auto mb-4 ${getPlanColor(plan.code)}`}>
                  <Icon className="h-6 w-6" />
                </div>
                <CardTitle className="text-2xl">{plan.name}</CardTitle>
                <CardDescription>{plan.description}</CardDescription>

                <div className="mt-4">
                  <span className="text-4xl font-bold text-gray-900">
                    ₦{(Number(plan.price) / 100).toLocaleString()}
                  </span>
                  <span className="text-gray-600 ml-2">
                    /{plan.billingCycle === 'yearly' ? 'year' : 'month'}
                  </span>
                </div>

                {plan.billingCycle === 'yearly' && (
                  <Badge variant="outline" className="mt-2">
                    Save 20% with yearly billing
                  </Badge>
                )}
              </CardHeader>

              <CardContent className="space-y-6">
                {/* Features */}
                <div className="space-y-3">
                  <h4 className="font-semibold text-sm uppercase tracking-wide text-gray-500">
                    Features
                  </h4>
                  <ul className="space-y-2">
                    {Array.isArray(plan.features) && plan.features.slice(0, 6).map((feature, index) => (
                      <li key={index} className="flex items-center text-sm">
                        <CheckCircle2 className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                        <span>{feature}</span>
                      </li>
                    ))}
                    {Array.isArray(plan.features) && plan.features.length > 6 && (
                      <li className="text-xs text-gray-500 text-center">
                        +{plan.features.length - 6} more features
                      </li>
                    )}
                  </ul>
                </div>

                {/* Action Button */}
                <Button
                  className="w-full"
                  variant={isCurrent ? "outline" : plan.code === 'PREMIUM' ? "default" : "outline"}
                  size="lg"
                  onClick={() => handleSubscribe(plan.id)}
                  disabled={isCurrent || (selectedPlanType === 'organization' && !activeOrg)}
                >
                  {isCurrent ? 'Current Plan' : `Get ${plan.name}`}
                </Button>

                {isCurrent && (
                  <p className="text-xs text-center text-gray-500">
                    You're currently on this plan
                  </p>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Comparison Table */}
      <Card className="max-w-7xl mx-auto mt-12">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Plan Comparison</CardTitle>
          <CardDescription>
            Detailed feature comparison across all plans
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr>
                  <th className="text-left p-4 border-b">Feature</th>
                  {filteredPlans.map(plan => (
                    <th key={plan.id} className="text-center p-4 border-b">
                      {plan.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Array.isArray(filteredPlans[0]?.features) && filteredPlans[0].features.map((feature, index) => (
                  <tr key={index} className="border-b">
                    <td className="p-4 font-medium">{feature}</td>
                    {filteredPlans.map(plan => (
                      <td key={plan.id} className="text-center p-4">
                        {Array.isArray(plan.features) && plan.features.includes(feature) ? (
                          <CheckCircle2 className="h-5 w-5 text-green-500 mx-auto" />
                        ) : (
                          <span className="text-gray-300">—</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* FAQ Section */}
      <Card className="max-w-4xl mx-auto">
        <CardHeader className="text-center">
          <CardTitle>Frequently Asked Questions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div>
            <h4 className="font-semibold mb-2">Can I change plans later?</h4>
            <p className="text-gray-600 text-sm">
              Yes, you can upgrade or downgrade your plan at any time. Changes will be prorated.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Is there a free trial?</h4>
            <p className="text-gray-600 text-sm">
              Yes, most plans come with a 14-day free trial. No credit card required to start.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-2">What payment methods do you accept?</h4>
            <p className="text-gray-600 text-sm">
              We accept all major credit cards and debit cards through our secure Paystack integration.
            </p>
          </div>

          <div>
            <h4 className="font-semibold mb-2">Can I cancel anytime?</h4>
            <p className="text-gray-600 text-sm">
              Yes, you can cancel your subscription at any time. You'll have access until the end of your billing period.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Phone Collection Modal */}
      <PhoneCollectionModal
        open={showModal}
        onClose={() => setShowModal(false)}
        onSkip={() => setShowModal(false)}
        onSuccess={handlePhoneSaved}
      />
    </div>
  );
}
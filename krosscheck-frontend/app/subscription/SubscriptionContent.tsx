// app/subscription/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { subscriptionService, Plan } from '@/lib/services/subscriptions';
import { getSectorById } from '@/lib/services/sectors';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, CheckCircle2, XCircle, ArrowLeft, CreditCard, Building2, User } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Separator } from '@/components/system/separator';
import { useToast } from '@/components/ui/use-toast';
import { useRequirePhone } from '@/hooks/useRequirePhone';
import { PhoneCollectionModal } from '@/components/PhoneCollectionModal';

type SubscriptionType = 'user' | 'org';

export default function SubscriptionPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, org } = useAuth();
  const { requirePhone, showModal, setShowModal, handlePhoneSaved } = useRequirePhone();

  const { toast } = useToast();

  // Get params from URL
  const returnUrl = searchParams.get('returnUrl') || '/dashboard/simulator/new';
  const sectorId = searchParams.get('sectorId');

  // State
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<string>('');
  const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>('user');
  const [sector, setSector] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [paymentWindow, setPaymentWindow] = useState<Window | null>(null);

  // Load plans and sector info on mount
  useEffect(() => {
    loadData();
  }, [sectorId]);

  const loadData = async () => {
    setLoading(true);
    setError(null);

    try {
      // Load plans
      const plansData = await subscriptionService.getPlans();
      console.log('📊 Loaded plans:', plansData);
      setPlans(plansData);

      // Set default selected plan (premium or first paid plan)
      const premiumPlan = plansData.find(p =>
        p.code?.toLowerCase().includes('premium') || Number(p.price) > 0
      );
      if (premiumPlan) {
        setSelectedPlan(premiumPlan.id);
      } else if (plansData.length > 0) {
        setSelectedPlan(plansData[0].id);
      }

      // Load sector if sectorId is provided
      if (sectorId) {
        const sectorData = await getSectorById(sectorId);
        setSector(sectorData);
      }
    } catch (err: any) {
      console.error('❌ Error loading data:', err);
      setError(err.message || 'Failed to load subscription data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubscribe = async () => {
    // 🔒 Check phone first
    if (!requirePhone()) {
      return; // Modal will show
    }
    if (!selectedPlan) {
      toast({
        title: 'No plan selected',
        description: 'Please select a subscription plan',
        variant: 'destructive',
      });
      return;
    }

    setProcessing(true);
    setError(null);

    try {
      console.log('🚀 Starting subscription process:', {
        sectorId: sectorId || 'org-features',
        planId: selectedPlan,
        type: subscriptionType
      });

      // Call subscription service
      const response = await subscriptionService.subscribeToSector(
        sectorId || '', // If no sectorId, it's an org-wide subscription
        selectedPlan,
        subscriptionType,
        {
          onPaymentRedirect: (url, reference) => {
            console.log('🔄 Opening payment window:', { url, reference });

            // Open payment window
            const width = 500;
            const height = 700;
            const left = (screen.width - width) / 2;
            const top = (screen.height - height) / 2;

            const windowFeatures = `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes,status=yes`;

            const popup = window.open(url, 'PaystackPayment', windowFeatures);
            setPaymentWindow(popup);

            toast({
              title: 'Payment window opened',
              description: 'Please complete your payment in the popup window',
            });
          },
          onPaymentSuccess: (result) => {
            console.log('✅ Payment successful:', result);

            toast({
              title: 'Success!',
              description: result.message || 'Subscription activated successfully',
            });

            // Close payment window if still open
            if (paymentWindow && !paymentWindow.closed) {
              paymentWindow.close();
            }

            // Redirect after success
            setTimeout(() => {
              router.push(returnUrl);
            }, 2000);
          },
          onPaymentError: (error) => {
            console.error('❌ Payment error:', error);

            toast({
              title: 'Payment failed',
              description: error,
              variant: 'destructive',
            });
          },
          onPaymentPending: (reference) => {
            console.log('⏳ Payment pending:', reference);

            toast({
              title: 'Processing payment',
              description: 'Your payment is being processed. This may take a few moments.',
            });
          }
        }
      );

      // Handle free subscription (no payment)
      if (!response.payment && response.subscription?.status === 'ACTIVE') {
        toast({
          title: 'Success!',
          description: 'Free subscription activated',
        });

        setTimeout(() => {
          router.push(returnUrl);
        }, 1500);
      }

    } catch (err: any) {
      console.error('❌ Subscription error:', err);

      setError(err.message || 'Failed to process subscription');
      toast({
        title: 'Subscription failed',
        description: err.message || 'An error occurred during subscription',
        variant: 'destructive',
      });
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    if (paymentWindow && !paymentWindow.closed) {
      paymentWindow.close();
    }
    subscriptionService.cancelPaymentFlow();
    router.back();
  };

  // Get plan badge color
  const getPlanBadge = (plan: Plan) => {
    const price = Number(plan.price);
    if (price === 0) return { text: 'FREE', variant: 'outline' };
    if (plan.code?.toLowerCase().includes('premium')) return { text: 'PREMIUM', variant: 'default' };
    if (plan.code?.toLowerCase().includes('pro')) return { text: 'PRO', variant: 'secondary' };
    return { text: 'PAID', variant: 'default' };
  };

  // Format price
  const formatPrice = (price: number | string) => {
    const numPrice = Number(price);
    if (numPrice === 0) return 'Free';
    return `₦${numPrice.toLocaleString()}`;
  };

  // Format billing cycle
  const formatBillingCycle = (cycle: string) => {
    switch (cycle?.toLowerCase()) {
      case 'monthly': return '/month';
      case 'yearly': return '/year';
      case 'quarterly': return '/quarter';
      default: return '';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-10 w-10 animate-spin text-primary mx-auto mb-4" />
          <p className="text-gray-600">Loading subscription plans...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-10">
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="mb-6"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>

          <h1 className="text-4xl font-bold text-gray-900 mb-4">
            {sector ? `Subscribe to ${sector.name}` : 'Choose a Plan'}
          </h1>

          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            {sector
              ? `Get access to ${sector.name} and start simulating`
              : 'Select the perfect plan for your needs'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive" className="mb-6">
            <XCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Subscription Type Tabs (for org-wide subscriptions) */}
        {!sector && (
          <Tabs
            value={subscriptionType}
            onValueChange={(v) => setSubscriptionType(v as SubscriptionType)}
            className="mb-8"
          >
            <TabsList className="grid w-full max-w-md mx-auto grid-cols-2">
              <TabsTrigger value="user" className="flex items-center gap-2">
                <User className="h-4 w-4" />
                Personal
              </TabsTrigger>
              <TabsTrigger value="org" className="flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Organization
              </TabsTrigger>
            </TabsList>

            <TabsContent value="user" className="mt-4 text-center text-sm text-gray-600">
              Subscribe personally with your individual account
              {user && <span className="block font-medium text-gray-900 mt-1">{user.email}</span>}
            </TabsContent>

            <TabsContent value="org" className="mt-4 text-center text-sm text-gray-600">
              Subscribe on behalf of your organization
              {org && <span className="block font-medium text-gray-900 mt-1">{org.name}</span>}
            </TabsContent>
          </Tabs>
        )}

        {/* Sector Info (if available) */}
        {sector && (
          <Card className="mb-8 bg-primary/5 border-primary/20">
            <CardContent className="pt-6">
              <div className="flex items-start gap-4">
                <div className="p-3 bg-primary/10 rounded-lg">
                  <CheckCircle2 className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-lg mb-1">{sector.name}</h3>
                  <p className="text-gray-600 mb-2">{sector.description}</p>
                  <Badge variant={sector.isPremium ? 'default' : 'secondary'}>
                    {sector.isPremium ? 'Premium Sector' : 'Free Sector'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Plans Grid */}
        {plans.length === 0 ? (
          <Card className="text-center py-12">
            <CardContent>
              <XCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Plans Available</h3>
              <p className="text-gray-600">Please try again later or contact support</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {plans.map((plan) => {
              const price = Number(plan.price);
              const isFree = price === 0;
              const isSelected = selectedPlan === plan.id;
              const badge = getPlanBadge(plan);

              return (
                <Card
                  key={plan.id}
                  className={`
                    relative cursor-pointer transition-all
                    ${isSelected
                      ? 'border-primary ring-2 ring-primary/20'
                      : 'hover:border-gray-300'
                    }
                    ${isFree ? 'bg-gradient-to-b from-white to-gray-50' : ''}
                  `}
                  onClick={() => setSelectedPlan(plan.id)}
                >
                  {isFree && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                      <Badge variant="secondary" className="bg-green-100 text-green-700 border-green-200">
                        Free Forever
                      </Badge>
                    </div>
                  )}

                  <CardHeader>
                    <div className="flex justify-between items-start">
                      <div>
                        <CardTitle className="text-xl mb-1">{plan.name}</CardTitle>
                        <CardDescription>{plan.description || 'Perfect for getting started'}</CardDescription>
                      </div>
                      <Badge variant={badge.variant as any}>{badge.text}</Badge>
                    </div>

                    <div className="mt-4">
                      <span className="text-3xl font-bold">{formatPrice(plan.price)}</span>
                      {!isFree && (
                        <span className="text-gray-600 ml-1">
                          {formatBillingCycle(plan.billingCycle)}
                        </span>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent>
                    <RadioGroup value={selectedPlan} onValueChange={setSelectedPlan}>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value={plan.id} id={plan.id} />
                        <Label htmlFor={plan.id} className="flex-grow cursor-pointer">
                          Select this plan
                        </Label>
                      </div>
                    </RadioGroup>

                    <Separator className="my-4" />

                    {/* Features */}
                    <div className="space-y-2">
                      <p className="text-sm font-medium text-gray-700">Features:</p>
                      {plan.features ? (
                        Object.entries(plan.features).map(([key, value]) => (
                          <div key={key} className="flex items-start gap-2 text-sm">
                            <CheckCircle2 className="h-4 w-4 text-green-500 mt-0.5 flex-shrink-0" />
                            <span className="text-gray-600">
                              <span className="font-medium capitalize">{key}:</span> {String(value)}
                            </span>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-gray-500">Standard features included</p>
                      )}
                    </div>
                  </CardContent>

                  <CardFooter>
                    <Button
                      variant={isSelected ? 'default' : 'outline'}
                      className="w-full"
                      onClick={() => setSelectedPlan(plan.id)}
                    >
                      {isSelected ? 'Selected' : 'Choose Plan'}
                    </Button>
                  </CardFooter>
                </Card>
              );
            })}
          </div>
        )}

        {/* Action Buttons */}
        {plans.length > 0 && (
          <div className="mt-8 flex flex-col sm:flex-row gap-4 justify-center">
            <Button
              size="lg"
              onClick={handleSubscribe}
              disabled={processing || !selectedPlan}
              className="min-w-[200px]"
            >
              {processing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="h-4 w-4 mr-2" />
                  Proceed to Payment
                </>
              )}
            </Button>

            <Button
              size="lg"
              variant="outline"
              onClick={handleCancel}
              disabled={processing}
            >
              Cancel
            </Button>
          </div>
        )}

        {/* Payment Info */}
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            Secure payment powered by Paystack. Your payment information is encrypted.
          </p>
          <div className="flex justify-center gap-4 mt-4">
            <img src="/images/paystack.svg" alt="Paystack" className="h-8 opacity-50" />
            <img src="/images/visa.svg" alt="Visa" className="h-8 opacity-50" />
            <img src="/images/mastercard.svg" alt="Mastercard" className="h-8 opacity-50" />
          </div>
        </div>
      </div>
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
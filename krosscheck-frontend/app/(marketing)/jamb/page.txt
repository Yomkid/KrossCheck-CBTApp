// app/jamb-pin/page.tsx - Landing Page
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { servicesService } from '@/lib/services/services.service';
import { useAuth } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import { Loader2, GraduationCap, Wallet, CreditCard, Shield, Zap, CheckCircle } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function JambPinPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const [jambService, setJambService] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchJambService();
  }, []);

  const fetchJambService = async () => {
    try {
      setLoading(true);
      const allServices = await servicesService.getMarketplaceServices();
      const jamb = allServices.find(s => s.code === 'JAMB');
      
      if (!jamb) {
        toast.error('JAMB service not available');
        return;
      }
      
      setJambService(jamb);
    } catch (error: any) {
      console.error('Failed to load JAMB service:', error);
      toast.error(error.message || 'Failed to load JAMB service');
    } finally {
      setLoading(false);
    }
  };

  const handleBuyClick = (variationCode: string) => {
    router.push(`/jamb-pin/checkout?variation=${variationCode}`);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-gray-600">Loading JAMB services...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Hero Section */}
        <div className="text-center mb-10 md:mb-12">
          <div className="inline-flex items-center justify-center w-16 h-16 md:w-20 md:h-20 rounded-full bg-blue-100 mb-4 md:mb-6">
            <GraduationCap className="h-8 w-8 md:h-10 md:w-10 text-blue-600" />
          </div>
          <h1 className="text-3xl md:text-4xl font-bold mb-3 md:mb-4 text-gray-900">
            Buy JAMB e-PIN Instantly
          </h1>
          <p className="text-lg md:text-xl text-gray-600 max-w-3xl mx-auto">
            Purchase JAMB registration PIN instantly. Available to everyone - no account needed!
          </p>
        </div>

        {/* Auth Status Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6 mb-8 md:mb-10">
          {/* Logged-in User Card */}
          {isAuthenticated && (
            <Card className="border-blue-200 bg-blue-50 hover:shadow-md transition-shadow">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-start gap-3 md:gap-4">
                  <div className="p-2 md:p-3 bg-blue-100 rounded-lg flex-shrink-0">
                    <Wallet className="h-5 w-5 md:h-6 md:w-6 text-blue-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base md:text-lg mb-1">Welcome back, {user?.firstName}!</h3>
                    <p className="text-sm md:text-base text-gray-700 mb-3">
                      You can pay with your wallet balance or card. Enjoy faster checkout!
                    </p>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push('/dashboard/wallet')}
                      className="text-xs md:text-sm"
                    >
                      View Wallet Balance
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Guest Card */}
          {!isAuthenticated && (
            <Card className="border-yellow-200 bg-yellow-50 hover:shadow-md transition-shadow">
              <CardContent className="p-4 md:p-6">
                <div className="flex items-start gap-3 md:gap-4">
                  <div className="p-2 md:p-3 bg-yellow-100 rounded-lg flex-shrink-0">
                    <CreditCard className="h-5 w-5 md:h-6 md:w-6 text-yellow-600" />
                  </div>
                  <div className="flex-1">
                    <h3 className="font-bold text-base md:text-lg mb-1">Guest Purchase Available</h3>
                    <p className="text-sm md:text-base text-gray-700 mb-3">
                      Pay with card only. No account needed!
                    </p>
                    <div className="flex gap-2">
                      <Button 
                        size="sm"
                        onClick={() => router.push('/login')}
                        className="text-xs md:text-sm"
                      >
                        Login to Use Wallet
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => router.push('/register')}
                        className="text-xs md:text-sm"
                      >
                        Register
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        {/* JAMB PIN Options */}
        <div className="mb-10 md:mb-12">
          <div className="flex items-center justify-between mb-6 md:mb-8">
            <h2 className="text-2xl md:text-3xl font-bold text-gray-900">
              Available PINs
            </h2>
            <Badge className="bg-green-100 text-green-800 hover:bg-green-200">
              <Zap className="h-3 w-3 md:h-4 md:w-4 mr-1" />
              Instant Delivery
            </Badge>
          </div>

          {jambService?.variations?.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <p className="text-gray-600">No JAMB PINs available at the moment.</p>
              </CardContent>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {jambService?.variations?.map((variation: any) => (
                <Card 
                  key={variation.variationCode}
                  className="hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/50"
                >
                  <CardContent className="p-6">
                    {/* Header */}
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-1">
                          {variation.name}
                        </h3>
                        <p className="text-gray-600 text-sm">JAMB Registration PIN</p>
                      </div>
                      {variation.mostPopular && (
                        <Badge className="bg-primary text-primary-foreground">
                          Most Popular
                        </Badge>
                      )}
                    </div>

                    {/* Price */}
                    <div className="mb-6">
                      <div className="text-3xl md:text-4xl font-bold text-blue-600 mb-2">
                        ₦{variation.sellingPrice.toLocaleString()}
                      </div>
                      
                      {/* Price Breakdown for JAMB */}
                      {variation.aggregatorPrice && (
                        <div className="text-sm text-gray-600 space-y-1 bg-gray-50 p-3 rounded-lg">
                          <div className="flex justify-between">
                            <span>JAMB Official Price:</span>
                            <span className="font-medium">₦{variation.aggregatorPrice.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Service Fee:</span>
                            <span className="font-medium">
                              ₦{(variation.sellingPrice - variation.aggregatorPrice).toLocaleString()}
                            </span>
                          </div>
                          <Separator className="my-2" />
                          <div className="flex justify-between font-bold">
                            <span>Total:</span>
                            <span>₦{variation.sellingPrice.toLocaleString()}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Features */}
                    <div className="space-y-2 mb-6">
                      <div className="flex items-center gap-2 text-sm">
                        <Shield className="h-4 w-4 text-green-500" />
                        <span>100% Official JAMB PIN</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <Zap className="h-4 w-4 text-blue-500" />
                        <span>Instant SMS & Email Delivery</span>
                      </div>
                      <div className="flex items-center gap-2 text-sm">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span>JAMB Profile Verification</span>
                      </div>
                    </div>

                    <Button 
                      className="w-full py-6 text-base md:text-lg font-semibold"
                      onClick={() => handleBuyClick(variation.variationCode)}
                    >
                      Buy Now
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* How It Works */}
        <Card className="mb-8 md:mb-10">
          <CardContent className="p-6 md:p-8">
            <h2 className="text-2xl md:text-3xl font-bold mb-6 md:mb-8 text-center">How It Works</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-8">
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-blue-100 text-blue-600 text-xl md:text-2xl font-bold mb-4">
                  1
                </div>
                <h3 className="font-bold text-lg md:text-xl mb-2">Select PIN Type</h3>
                <p className="text-gray-600">Choose your preferred JAMB registration PIN</p>
              </div>
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-blue-100 text-blue-600 text-xl md:text-2xl font-bold mb-4">
                  2
                </div>
                <h3 className="font-bold text-lg md:text-xl mb-2">Enter Details</h3>
                <p className="text-gray-600">Provide JAMB Profile Code & contact information</p>
              </div>
              <div className="text-center">
                <div className="inline-flex items-center justify-center w-12 h-12 md:w-16 md:h-16 rounded-full bg-blue-100 text-blue-600 text-xl md:text-2xl font-bold mb-4">
                  3
                </div>
                <h3 className="font-bold text-lg md:text-xl mb-2">Get PIN Instantly</h3>
                <p className="text-gray-600">Receive PIN via SMS & Email immediately after payment</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Need Help Section */}
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardContent className="p-6 md:p-8">
            <div className="flex flex-col md:flex-row items-center justify-between gap-6">
              <div>
                <h3 className="text-xl md:text-2xl font-bold mb-2">Need Help With Your Purchase?</h3>
                <p className="text-gray-600">
                  Our support team is available 24/7 to assist you with JAMB PIN purchases.
                </p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={() => router.push('/help/faq')}>
                  View FAQ
                </Button>
                <Button onClick={() => router.push('/support')}>
                  Contact Support
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
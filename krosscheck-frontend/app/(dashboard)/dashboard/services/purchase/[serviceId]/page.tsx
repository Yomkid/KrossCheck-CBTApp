// src/app/(dashboard)/services/purchase/[serviceId]/page.tsx - ABSOLUTE FINAL
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { PurchaseForm } from '../../components/PurchaseForm';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import { servicesService } from '@/lib/services/services.service';
import type { 
  PublicServiceProduct, 
  PublicServiceVariation,
  PurchaseServiceDto,
  GuestPurchaseDto,
  PurchaseResponse,
  PaymentInitResponse,
  PurchaseSuccessResponse,
} from '@/lib/types/services';
import { walletService } from '@/lib/services/wallet.service';
import {
  ArrowLeft,
  ShoppingCart,
  Shield,
  Clock,
  CheckCircle,
  AlertCircle,
  Info,
  Zap,
  Users,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Storage keys for persistence
const STORAGE_KEYS = {
  selectedVariation: (serviceId: string) => `selected_variation_${serviceId}`,
  currentStep: (serviceId: string, variationCode: string) => `purchase_step_${serviceId}_${variationCode}`,
};

function PurchasePageContent() {
  const params = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const serviceId = params.serviceId as string;

  const [service, setService] = useState<PublicServiceProduct | null>(null);
  const [variations, setVariations] = useState<PublicServiceVariation[]>([]);
  const [selectedVariation, setSelectedVariation] = useState<PublicServiceVariation | null>(null);
  const [loading, setLoading] = useState(true);
  const [purchaseStep, setPurchaseStep] = useState<'details' | 'customer' | 'payment' | 'verification'>('details');
  const [isGuest, setIsGuest] = useState(false);
  const [isAgent, setIsAgent] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number | null>(null);

  // Restore state on mount
  useEffect(() => {
    const savedVariationCode = localStorage.getItem(STORAGE_KEYS.selectedVariation(serviceId));
    
    if (savedVariationCode && variations.length > 0) {
      const savedVariation = variations.find(v => v.variationCode === savedVariationCode);
      if (savedVariation) {
        setSelectedVariation(savedVariation);
        
        // Restore step
        const savedStep = localStorage.getItem(STORAGE_KEYS.currentStep(serviceId, savedVariationCode));
        if (savedStep && ['details', 'customer', 'payment', 'verification'].includes(savedStep)) {
          setPurchaseStep(savedStep as any);
        }
      }
    }
  }, [serviceId, variations]);

  useEffect(() => {
    fetchServiceData();
    fetchWalletBalance();

    // Check URL params
    const variationCode = searchParams.get('variation');
    if (variationCode) {
      setTimeout(() => {
        handleSelectVariation(variationCode);
      }, 500);
    }

    const userType = searchParams.get('type');
    if (userType === 'guest') {
      setIsGuest(true);
    } else if (userType === 'agent') {
      setIsAgent(true);
    }
  }, [serviceId, searchParams]);

  const fetchWalletBalance = async () => {
    try {
      const wallet = await walletService.getMyWallet();
      setWalletBalance(wallet.balance);
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error);
      setWalletBalance(null);
    }
  };

  const fetchServiceData = async () => {
    try {
      setLoading(true);
      const allServices = await servicesService.getMarketplaceServices();
      const serviceData = allServices.find(s => s.id === serviceId);

      if (!serviceData) {
        toast.error('Service not found');
        router.push('/services');
        return;
      }

      if (!serviceData.isActive) {
        toast.error('This service is currently unavailable');
        router.push('/services');
        return;
      }

      const activeVariations = serviceData.variations?.filter(v => v.isActive) || [];
      if (activeVariations.length === 0) {
        toast.error('No pricing options available for this service');
        router.push('/services');
        return;
      }

      setService(serviceData);
      setVariations(activeVariations);

      if (activeVariations.length > 0 && !selectedVariation) {
        setSelectedVariation(activeVariations[0]);
      }
    } catch (error: any) {
      console.error('Failed to fetch service:', error);
      toast.error(error.message || 'Failed to load service details');
      router.push('/services');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectVariation = (variationCode: string) => {
    const variation = variations.find(v => v.variationCode === variationCode);
    if (variation) {
      setSelectedVariation(variation);
      setPurchaseStep('customer');
      
      // Save to localStorage
      localStorage.setItem(STORAGE_KEYS.selectedVariation(serviceId), variationCode);
      localStorage.setItem(STORAGE_KEYS.currentStep(serviceId, variationCode), 'customer');
    }
  };

  const handleStepChange = (step: 'details' | 'customer' | 'payment' | 'verification') => {
    setPurchaseStep(step);
    
    // Save step to localStorage
    if (selectedVariation) {
      localStorage.setItem(STORAGE_KEYS.currentStep(serviceId, selectedVariation.variationCode), step);
    }
  };

  const handlePurchaseSubmit = async (purchaseData: PurchaseServiceDto | GuestPurchaseDto) => {
    setLoading(true);

    try {
      let response: PurchaseResponse;

      // Determine which endpoint to call
      if (isGuest) {
        response = await servicesService.guestPurchase(purchaseData as GuestPurchaseDto);
      } else if (isAgent) {
        response = await servicesService.agentPurchase(purchaseData as PurchaseServiceDto);
      } else {
        response = await servicesService.purchaseService(purchaseData as PurchaseServiceDto);
      }

      // Handle response based on type
      if ('requiresPayment' in response && response.requiresPayment) {
        // Card payment - redirect to payment URL
        const paymentResponse = response as PaymentInitResponse;
        
        toast.loading('Redirecting to payment gateway...');

        // Save payment reference for callback handling
        if (paymentResponse.reference) {
          localStorage.setItem('pending_payment_reference', paymentResponse.reference);
          localStorage.setItem('pending_payment_service', JSON.stringify({
            serviceId: service?.id,
            variationCode: selectedVariation?.variationCode,
          }));
        }

        setTimeout(() => {
          window.location.href = paymentResponse.paymentUrl;
        }, 1500);
      } else {
        // Wallet payment successful
        const successResponse = response as PurchaseSuccessResponse;
        
        toast.success(successResponse.message || 'Purchase successful!');

        // Update wallet balance
        if (purchaseData.payWithWallet) {
          await fetchWalletBalance();
        }

        // Clear saved form data
        if (selectedVariation) {
          const formKey = `purchase_form_${serviceId}_${selectedVariation.variationCode}`;
          localStorage.removeItem(formKey);
          localStorage.removeItem(STORAGE_KEYS.currentStep(serviceId, selectedVariation.variationCode));
          localStorage.removeItem(STORAGE_KEYS.selectedVariation(serviceId));
        }

        // Redirect to receipt page
        if (successResponse.reference) {
          router.push(`/services/receipt/${successResponse.reference}`);
        } else {
          router.push('/services/my-purchases');
        }
      }
    } catch (error: any) {
      console.error('Purchase failed:', error);

      // Extract error message from backend
      let errorMessage = 'Purchase failed. Please try again.';

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.details) {
        errorMessage = error.response.data.details;
      } else if (error.message) {
        errorMessage = error.message;
      } else if (error.toString().includes('Network Error')) {
        errorMessage = 'Network error. Please check your internet connection and try again.';
      } else if (error.toString().includes('timeout')) {
        errorMessage = 'Request timeout. The server is taking too long to respond.';
      }

      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Payment callback handler
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const paymentStatus = urlParams.get('payment_status');
    const reference = urlParams.get('reference') || localStorage.getItem('pending_payment_reference');

    if (paymentStatus === 'success' && reference) {
      toast.success('Payment successful! Processing your purchase...');

      // Check payment status
      const checkStatus = async () => {
        try {
          const status = await servicesService.checkPaymentStatus(reference);

          if (status.status === 'completed') {
            toast.dismiss();
            toast.success('Purchase completed!');

            // Clear saved data
            localStorage.removeItem('pending_payment_reference');
            localStorage.removeItem('pending_payment_service');
            
            const savedService = localStorage.getItem('pending_payment_service');
            if (savedService) {
              const { serviceId: svcId, variationCode } = JSON.parse(savedService);
              const formKey = `purchase_form_${svcId}_${variationCode}`;
              localStorage.removeItem(formKey);
              localStorage.removeItem(STORAGE_KEYS.currentStep(svcId, variationCode));
              localStorage.removeItem(STORAGE_KEYS.selectedVariation(svcId));
            }

            // Redirect to receipt
            router.push(`/services/receipt/${reference}`);
          } else {
            // Still pending, check again
            setTimeout(checkStatus, 3000);
          }
        } catch (error) {
          console.error('Failed to check payment status:', error);
        }
      };

      checkStatus();
    } else if (paymentStatus === 'failed') {
      toast.error('Payment failed. Please try again.');
      localStorage.removeItem('pending_payment_reference');
      localStorage.removeItem('pending_payment_service');
    }
  }, [router]);

  const calculateTotal = (quantity: number = 1) => {
    if (!selectedVariation) return 0;
    return servicesService.calculateTotal(selectedVariation.sellingPrice, quantity);
  };

  const canUseWallet = () => {
    if (isGuest) return false;
    if (!walletBalance) return false;
    if (!selectedVariation) return false;
    return walletBalance >= calculateTotal();
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading service details...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!service || !selectedVariation) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <AlertCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium mb-2">Service not available</h3>
          <Button onClick={() => router.push('/services')}>
            Browse Services
          </Button>
        </div>
      </div>
    );
  }

  const serviceIcon = servicesService.getServiceIcon(service.code);

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            onClick={() => router.push('/services')}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Services
          </Button>
          <div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight flex items-center gap-2">
              <span className="text-2xl">{serviceIcon}</span>
              {service.name}
            </h1>
            <p className="text-muted-foreground mt-1">
              Complete your purchase in a few simple steps
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isGuest && (
            <Badge variant="outline" className="bg-yellow-50">
              Guest Purchase
            </Badge>
          )}
          {isAgent && (
            <Badge variant="outline" className="bg-blue-50">
              Agent Purchase
            </Badge>
          )}
          <Badge variant={service.isActive ? 'default' : 'outline'}>
            {service.isActive ? 'Available' : 'Unavailable'}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Purchase Form */}
        <div className="lg:col-span-2 space-y-6">
          {/* Progress Steps */}
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div className={cn(
                  "flex items-center gap-2",
                  purchaseStep === 'details' ? 'text-primary' : 'text-gray-400'
                )}>
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center",
                    purchaseStep === 'details' ? 'bg-primary text-white' : 'bg-gray-100'
                  )}>
                    1
                  </div>
                  <span className="font-medium hidden sm:inline">Select Option</span>
                  <span className="font-medium sm:hidden">Option</span>
                </div>

                <div className="h-1 w-8 bg-gray-200"></div>

                <div className={cn(
                  "flex items-center gap-2",
                  purchaseStep === 'customer' ? 'text-primary' : 'text-gray-400'
                )}>
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center",
                    purchaseStep === 'customer' ? 'bg-primary text-white' : 'bg-gray-100'
                  )}>
                    2
                  </div>
                  <span className="font-medium hidden sm:inline">Customer Info</span>
                  <span className="font-medium sm:hidden">Info</span>
                </div>

                <div className="h-1 w-8 bg-gray-200"></div>

                <div className={cn(
                  "flex items-center gap-2",
                  purchaseStep === 'payment' ? 'text-primary' : 'text-gray-400'
                )}>
                  <div className={cn(
                    "h-8 w-8 rounded-full flex items-center justify-center",
                    purchaseStep === 'payment' ? 'bg-primary text-white' : 'bg-gray-100'
                  )}>
                    3
                  </div>
                  <span className="font-medium">Payment</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Service Variations Selection */}
          {purchaseStep === 'details' && (
            <Card>
              <CardHeader>
                <CardTitle>Select Service Option</CardTitle>
                <CardDescription>
                  Choose the specific service variation you want to purchase
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {variations.map(variation => (
                    <Card
                      key={variation.variationCode}
                      className={cn(
                        "cursor-pointer hover:border-primary transition-colors",
                        selectedVariation?.variationCode === variation.variationCode && "border-primary bg-primary/5"
                      )}
                      onClick={() => handleSelectVariation(variation.variationCode)}
                    >
                      <CardContent className="p-6">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <h4 className="font-medium text-lg">{variation.name}</h4>
                            <p className="text-sm text-gray-500">
                              Code: {variation.variationCode}
                            </p>
                          </div>
                          <div className="text-right">
                            <div className="text-2xl font-bold">
                              ₦{variation.sellingPrice.toLocaleString()}
                            </div>
                            {variation.fixedPrice && (
                              <p className="text-xs text-gray-500">Fixed Price</p>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span className="text-gray-600">Status</span>
                            <span className={cn(
                              "font-medium",
                              variation.isActive ? "text-green-600" : "text-red-600"
                            )}>
                              {variation.isActive ? 'Available' : 'Unavailable'}
                            </span>
                          </div>

                          <Button
                            className="w-full mt-4"
                            disabled={!variation.isActive}
                            onClick={() => handleSelectVariation(variation.variationCode)}
                          >
                            Select This Option
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Purchase Form */}
          {(purchaseStep === 'customer' || purchaseStep === 'payment' || purchaseStep === 'verification') && (
            <Card>
              <CardHeader>
                <CardTitle>Complete Purchase</CardTitle>
                <CardDescription>
                  Provide customer details and complete payment
                </CardDescription>
              </CardHeader>
              <CardContent>
                {selectedVariation && (
                  <PurchaseForm
                    service={service}
                    variation={selectedVariation}
                    onSubmit={handlePurchaseSubmit}
                    onStepChange={handleStepChange}
                    currentStep={purchaseStep}
                    isGuest={isGuest}
                    isAgent={isAgent}
                    walletBalance={walletBalance}
                    canUseWallet={canUseWallet()}
                  />
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Order Summary */}
        <div className="space-y-6">
          {/* Order Summary */}
          <Card>
            <CardHeader>
              <CardTitle>Order Summary</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Service</span>
                  <span className="font-medium">{service.name}</span>
                </div>

                {selectedVariation && (
                  <>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Option</span>
                      <span className="font-medium">{selectedVariation.name}</span>
                    </div>

                    <div className="flex justify-between">
                      <span className="text-gray-600">Unit Price</span>
                      <span className="font-medium">
                        ₦{selectedVariation.sellingPrice.toLocaleString()}
                      </span>
                    </div>

                    <Separator />

                    <div className="flex justify-between text-lg font-bold">
                      <span>Total</span>
                      <span>₦{calculateTotal().toLocaleString()}</span>
                    </div>

                    {/* Wallet Balance */}
                    {walletBalance !== null && !isGuest && (
                      <>
                        <Separator />
                        <div className="flex justify-between">
                          <span className="text-gray-600">Wallet Balance</span>
                          <span className={cn(
                            "font-medium",
                            canUseWallet() ? "text-green-600" : "text-red-600"
                          )}>
                            ₦{walletBalance.toLocaleString()}
                          </span>
                        </div>
                        {!canUseWallet() && walletBalance < calculateTotal() && (
                          <p className="text-xs text-red-600">
                            Insufficient balance. Need ₦{(calculateTotal() - walletBalance).toLocaleString()} more.
                          </p>
                        )}
                      </>
                    )}
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Service Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-4 w-4" />
                Service Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex items-center gap-2">
                <Shield className="h-4 w-4 text-green-500" />
                <span className="text-sm">100% Secure Payment</span>
              </div>

              <div className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-blue-500" />
                <span className="text-sm">Instant Delivery</span>
              </div>

              <div className="flex items-center gap-2">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <span className="text-sm">Verified Service Provider</span>
              </div>

              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-500" />
                <span className="text-sm">24/7 Support Available</span>
              </div>
            </CardContent>
          </Card>

          {/* Service Description */}
          {service.description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">About This Service</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-600">{service.description}</p>
              </CardContent>
            </Card>
          )}

          {/* Need Help */}
          <Card>
            <CardContent className="pt-6">
              <div className="text-center">
                <h4 className="font-medium mb-2">Need Help?</h4>
                <p className="text-sm text-gray-600 mb-4">
                  Our support team is here to assist you
                </p>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => router.push('/support')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function PurchasePage() {
  return (
    <Suspense fallback={
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading purchase page...</p>
          </div>
        </div>
      </div>
    }>
      <PurchasePageContent />
    </Suspense>
  );
}
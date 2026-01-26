// src/app/(dashboard)/services/purchase/[serviceId]/page.tsx - FIXED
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
  Loader2,
  ChevronRight,
  Check,
  Wallet as WalletIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { ServiceIcon } from '@/components/services/ServiceIcon';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/system/tooltip';

// Storage keys for persistence
const STORAGE_KEYS = {
  selectedVariation: (serviceId: string) => `selected_variation_${serviceId}`,
  currentStep: (serviceId: string, variationCode: string) => `purchase_step_${serviceId}_${variationCode}`,
  formData: (serviceId: string, variationCode: string) => `purchase_form_${serviceId}_${variationCode}`,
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
        router.push('/dashboard/services');
        return;
      }

      if (!serviceData.isActive) {
        toast.error('This service is currently unavailable');
        router.push('/dashboard/services');
        return;
      }

      const activeVariations = serviceData.variations?.filter(v => v.isActive) || [];
      if (activeVariations.length === 0) {
        toast.error('No pricing options available for this service');
        router.push('/dashboard/services');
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
      router.push('/dashboard/services');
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
          const formKey = STORAGE_KEYS.formData(serviceId, selectedVariation.variationCode);
          localStorage.removeItem(formKey);
          localStorage.removeItem(STORAGE_KEYS.currentStep(serviceId, selectedVariation.variationCode));
          localStorage.removeItem(STORAGE_KEYS.selectedVariation(serviceId));
        }

        // Redirect to receipt page
        if (successResponse.reference) {
          router.push(`/dashboard/services/receipt/${successResponse.reference}`);
        } else {
          router.push('/dashboard/services/my-purchases');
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
              const formKey = STORAGE_KEYS.formData(svcId, variationCode);
              localStorage.removeItem(formKey);
              localStorage.removeItem(STORAGE_KEYS.currentStep(svcId, variationCode));
              localStorage.removeItem(STORAGE_KEYS.selectedVariation(svcId));
            }

            // Redirect to receipt
            router.push(`/dashboard/services/receipt/${reference}`);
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

  const calculateSubtotal = (quantity: number = 1) => {
    if (!selectedVariation) return 0;

    // For JAMB: Use actual aggregatorPrice from backend (JAMB official price)
    if (service?.code === 'JAMB') {
      // TypeScript: aggregatorPrice is optional, so we check if it exists
      const aggregatorPrice = 'aggregatorPrice' in selectedVariation
        ? (selectedVariation as any).aggregatorPrice
        : selectedVariation.sellingPrice;

      return aggregatorPrice * quantity;
    }

    // For other services: Use selling price as subtotal (no breakdown)
    return selectedVariation.sellingPrice * quantity;
  };

  const calculateServiceFee = (quantity: number = 1) => {
    if (!selectedVariation) return 0;

    // Only show service fee breakdown for JAMB (required by JAMB)
    if (service?.code === 'JAMB') {
      const subtotal = calculateSubtotal(quantity);
      const total = selectedVariation.sellingPrice * quantity;
      return total - subtotal;
    }

    // For other services: No breakdown (service fee included in price)
    return 0;
  };

  const calculateTotal = (quantity: number = 1) => {
    if (!selectedVariation) return 0;
    return selectedVariation.sellingPrice * quantity;
  };

  const canUseWallet = () => {
    if (isGuest) return false;
    if (!walletBalance) return false;
    if (!selectedVariation) return false;
    return walletBalance >= calculateTotal();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-gray-600">Loading service details...</p>
        </div>
      </div>
    );
  }

  if (!service || !selectedVariation) {
    return (
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4">
        <div className="text-center">
          <AlertCircle className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium mb-2">Service not available</h3>
          <Button onClick={() => router.push('/dashboard/services')}>
            Browse Services
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/50">
      <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 sm:py-6 max-w-6xl">
        {/* Mobile Header */}
        <div className="mb-4 sm:mb-6">
          <Button
            variant="ghost"
            onClick={() => router.push('/dashboard/services')}
            className="mb-3 -ml-2"
            size="sm"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            <span className="text-sm">Back</span>
          </Button>

          <div className="flex items-start gap-3 sm:gap-4">
            <div className="flex-shrink-0">
              <ServiceIcon
                serviceCode={service.code}
                size="lg"
                showBackground={true}
              />
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-lg sm:text-xl md:text-2xl font-bold tracking-tight">
                {service.name}
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5 line-clamp-2">
                Complete your purchase in a few simple steps
              </p>
              <div className="flex items-center gap-2 mt-2">
                {isGuest && (
                  <Badge variant="outline" className="bg-yellow-50 text-xs">
                    Guest
                  </Badge>
                )}
                {isAgent && (
                  <Badge variant="outline" className="bg-blue-50 text-xs">
                    Agent
                  </Badge>
                )}
                <Badge variant={service.isActive ? 'default' : 'outline'} className="text-xs">
                  {service.isActive ? 'Available' : 'Unavailable'}
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Progress Steps - Mobile Optimized */}
        <Card className="mb-4 sm:mb-6 overflow-hidden">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center justify-between">
              {/* Step 1 */}
              <div className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                <div className={cn(
                  "h-8 w-8 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition-all",
                  purchaseStep === 'details'
                    ? 'bg-primary text-white shadow-md'
                    : selectedVariation
                      ? 'bg-green-100 text-green-600'
                      : 'bg-gray-100 text-gray-400'
                )}>
                  {selectedVariation ? <Check className="h-4 w-4 sm:h-5 sm:w-5" /> : '1'}
                </div>
                <span className={cn(
                  "text-[10px] sm:text-xs font-medium text-center",
                  purchaseStep === 'details' ? 'text-primary' : 'text-gray-500'
                )}>
                  Select
                </span>
              </div>

              {/* Connector */}
              <div className={cn(
                "h-0.5 flex-1 mx-1 sm:mx-2 transition-all",
                selectedVariation ? 'bg-primary' : 'bg-gray-200'
              )} />

              {/* Step 2 */}
              <div className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                <div className={cn(
                  "h-8 w-8 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition-all",
                  purchaseStep === 'customer' || purchaseStep === 'payment'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-100 text-gray-400'
                )}>
                  2
                </div>
                <span className={cn(
                  "text-[10px] sm:text-xs font-medium text-center",
                  purchaseStep === 'customer' || purchaseStep === 'payment' ? 'text-primary' : 'text-gray-500'
                )}>
                  Details
                </span>
              </div>

              {/* Connector */}
              <div className={cn(
                "h-0.5 flex-1 mx-1 sm:mx-2 transition-all",
                purchaseStep === 'payment' ? 'bg-primary' : 'bg-gray-200'
              )} />

              {/* Step 3 */}
              <div className="flex flex-col items-center gap-1 sm:gap-2 flex-1">
                <div className={cn(
                  "h-8 w-8 sm:h-10 sm:w-10 rounded-full flex items-center justify-center transition-all",
                  purchaseStep === 'payment'
                    ? 'bg-primary text-white shadow-md'
                    : 'bg-gray-100 text-gray-400'
                )}>
                  3
                </div>
                <span className={cn(
                  "text-[10px] sm:text-xs font-medium text-center",
                  purchaseStep === 'payment' ? 'text-primary' : 'text-gray-500'
                )}>
                  Payment
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
          {/* Left Column: Purchase Form */}
          <div className="lg:col-span-2 space-y-4">
            {/* Service Variations Selection */}
            {purchaseStep === 'details' && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Select Option</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Choose your preferred service option
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {variations.map(variation => (
                    <Card
                      key={variation.variationCode}
                      className={cn(
                        "cursor-pointer transition-all border-2",
                        selectedVariation?.variationCode === variation.variationCode
                          ? "border-primary bg-primary/5 shadow-sm"
                          : "border-gray-200 hover:border-primary/50"
                      )}
                      onClick={() => handleSelectVariation(variation.variationCode)}
                    >
                      <CardContent className="p-3 sm:p-4">
                        <div className="flex items-center gap-3">
                          {/* Icon */}
                          <div className="flex-shrink-0">
                            <ServiceIcon
                              serviceCode={service.code}
                              size="md"
                              showBackground={true}
                            />
                          </div>

                          {/* Content */}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium text-sm sm:text-base truncate">
                              {variation.name}
                            </h4>
                            {/* <p className="text-xs text-gray-500 mt-0.5 truncate">
                              {variation.variationCode}
                            </p> */}
                            <div className="flex items-center gap-2 mt-1">
                              <Badge
                                variant={variation.isActive ? "default" : "secondary"}
                                className="text-[10px] px-1.5 py-0"
                              >
                                {variation.isActive ? 'Available' : 'Unavailable'}
                              </Badge>
                              {variation.fixedPrice && (
                                <Badge variant="outline" className="text-[10px] px-1.5 py-0">
                                  Fixed Price
                                </Badge>
                              )}
                            </div>
                          </div>

                          {/* Price */}
                          {/* Price */}
                          <div className="text-right flex-shrink-0">
                            <div className="text-base sm:text-lg md:text-xl font-bold text-primary">
                              ₦{(() => {
                                const price = service.code === 'JAMB' && 'aggregatorPrice' in variation
                                  ? (variation as any).aggregatorPrice
                                  : variation.sellingPrice;
                                return Number(price).toLocaleString();
                              })()}
                            </div>
                            {service.code === 'JAMB' && (
                              <p className="text-[10px] text-gray-500 mt-0.5">
                                Service fee may apply
                              </p>
                            )}
                          </div>

                          {/* Arrow */}
                          <ChevronRight className={cn(
                            "h-5 w-5 flex-shrink-0 transition-colors",
                            selectedVariation?.variationCode === variation.variationCode
                              ? "text-primary"
                              : "text-gray-400"
                          )} />
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Purchase Form */}
            {(purchaseStep === 'customer' || purchaseStep === 'payment' || purchaseStep === 'verification') && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-base sm:text-lg">Complete Purchase</CardTitle>
                  <CardDescription className="text-xs sm:text-sm">
                    Provide customer details and payment method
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

          {/* Right Column: Order Summary - Sticky on Desktop */}
          <div className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            {/* Order Summary */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg flex items-center gap-2">
                  <ShoppingCart className="h-4 w-4" />
                  Order Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Service</span>
                  <span className="font-medium text-right truncate ml-2">{service.name}</span>
                </div>

                {selectedVariation && (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Option</span>
                      <span className="font-medium text-right truncate ml-2">
                        {selectedVariation.name}
                      </span>
                    </div>

                    <Separator />

                    {/* Conditional display based on service type */}
                    {service.code === 'JAMB' ? (
                      // JAMB: Show transparent breakdown (required by JAMB)
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">JAMB Official Price</span>
                          <span className="font-medium">
                            ₦{calculateSubtotal().toLocaleString()}
                          </span>
                        </div>

                        {calculateServiceFee() > 0 && (
                          <div className="flex justify-between text-sm">
                            <div className="flex items-center gap-1 text-gray-600">
                              <span>Platform Service Fee</span>
                              <TooltipProvider>
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <Info className="h-3 w-3 cursor-help" />
                                  </TooltipTrigger>
                                  <TooltipContent className="max-w-xs">
                                    <p className="text-xs">
                                      Processing and convenience fee for online purchase
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TooltipProvider>
                            </div>
                            <span className="text-gray-600">
                              ₦{calculateServiceFee().toLocaleString()}
                            </span>
                          </div>
                        )}

                        <Separator />

                        <div className="flex justify-between text-base sm:text-lg font-bold">
                          <span>Total Amount</span>
                          <span className="text-primary">₦{calculateTotal().toLocaleString()}</span>
                        </div>

                        {/* JAMB Compliance Notice */}
                        <div className="mt-2 p-2 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-xs text-blue-800 flex items-start gap-1">
                            <Info className="h-3 w-3 mt-0.5 flex-shrink-0" />
                            <span>
                              JAMB official price: ₦{calculateSubtotal().toLocaleString()}.<br />
                              Service fee is for online convenience and instant delivery.
                            </span>
                          </p>
                        </div>
                      </>
                    ) : (
                      // Other services: Simple display
                      <>
                        <div className="flex justify-between text-sm">
                          <span className="text-gray-600">Price</span>
                          <span className="font-medium">
                            ₦{selectedVariation.sellingPrice.toLocaleString()}
                          </span>
                        </div>

                        <Separator />

                        <div className="flex justify-between text-base sm:text-lg font-bold">
                          <span>Total Amount</span>
                          <span className="text-primary">₦{calculateTotal().toLocaleString()}</span>
                        </div>
                      </>
                    )}

                    {/* Wallet Balance */}
                    {walletBalance !== null && !isGuest && (
                      <>
                        <Separator />
                        <div className="bg-gray-50 rounded-lg p-3">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs text-gray-600 flex items-center gap-1">
                              <WalletIcon className="h-3 w-3" />
                              Wallet Balance
                            </span>
                            <span className={cn(
                              "text-sm font-semibold",
                              canUseWallet() ? "text-green-600" : "text-red-600"
                            )}>
                              ₦{walletBalance.toLocaleString()}
                            </span>
                          </div>
                          {!canUseWallet() && walletBalance < calculateTotal() && (
                            <p className="text-[10px] sm:text-xs text-red-600 flex items-center gap-1">
                              <AlertCircle className="h-3 w-3 flex-shrink-0" />
                              Need ₦{(calculateTotal() - walletBalance).toLocaleString()} more
                            </p>
                          )}
                        </div>
                      </>
                    )}
                  </>
                )}
              </CardContent>
            </Card>

            {/* Service Info */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Info className="h-4 w-4" />
                  Service Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <Shield className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-500 flex-shrink-0" />
                  <span>Secure Payment</span>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <Zap className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-blue-500 flex-shrink-0" />
                  <span>Instant Delivery</span>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <CheckCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-500 flex-shrink-0" />
                  <span>Verified Provider</span>
                </div>

                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-orange-500 flex-shrink-0" />
                  <span>24/7 Support</span>
                </div>
              </CardContent>
            </Card>

            {/* Service Description */}
            {service.description && (
              <Card className="hidden sm:block">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">About</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    {service.description}
                  </p>
                </CardContent>
              </Card>
            )}

            {/* Need Help */}
            <Card className="bg-gradient-to-br from-primary/5 to-transparent border-primary/20">
              <CardContent className="p-4 text-center">
                <Users className="h-8 w-8 mx-auto mb-2 text-primary" />
                <h4 className="font-medium text-sm mb-1">Need Help?</h4>
                <p className="text-xs text-gray-600 mb-3">
                  We're here 24/7
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => router.push('/support')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Contact Support
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PurchasePage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    }>
      <PurchasePageContent />
    </Suspense>
  );
}
// app/jamb-pin/checkout/page.tsx - BEAUTIFUL STEP-BY-STEP DESIGN
'use client';

import { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { JambPurchaseForm } from '../components/JambPurchaseForm';
import { servicesService } from '@/lib/services/services.service';
import { useAuth } from '@/contexts/AuthContext'
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/system/separator';
import {
    ArrowLeft,
    Loader2,
    Shield,
    Zap,
    CheckCircle,
    Info,
    GraduationCap,
    Wallet as WalletIcon,
    CreditCard,
    Check,
    ChevronRight,
    User,
    Settings,
    CreditCard as CardIcon,
    LucideIcon
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Navbar } from '@/components/landing/Navbar';

// Step definition
type CheckoutStep = 'select' | 'details' | 'payment';

function CheckoutPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    // Fix: Derive isAuthenticated from user existence
    const isAuthenticated = !!user;

    const [jambService, setJambService] = useState<any>(null);
    const [variations, setVariations] = useState<any[]>([]);
    const [selectedVariation, setSelectedVariation] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [currentStep, setCurrentStep] = useState<CheckoutStep>('select');
    const [walletBalance, setWalletBalance] = useState<number | null>(null);

    useEffect(() => {
        fetchServiceData();
    }, []);

    useEffect(() => {
        const variationCode = searchParams.get('variation');
        if (variationCode && variations.length > 0) {
            const variation = variations.find(v => v.variationCode === variationCode);
            if (variation) {
                setSelectedVariation(variation);
                setCurrentStep('details'); // Skip to details if variation is preselected
            }
        }
    }, [searchParams, variations]);

    const fetchServiceData = async () => {
        try {
            setLoading(true);
            const allServices = await servicesService.getMarketplaceServices();
            const serviceData = allServices.find(s => s.code === 'JAMB');

            if (!serviceData) {
                toast.error('JAMB service not found');
                router.push('/jamb-pin');
                return;
            }

            if (!serviceData.isActive) {
                toast.error('JAMB PIN service is currently unavailable');
                router.push('/jamb-pin');
                return;
            }

            const activeVariations = serviceData.variations?.filter(v => v.isActive) || [];
            if (activeVariations.length === 0) {
                toast.error('No JAMB PIN options available');
                router.push('/jamb-pin');
                return;
            }

            setJambService(serviceData);
            setVariations(activeVariations);

            // Select first variation by default
            if (activeVariations.length > 0 && !selectedVariation) {
                setSelectedVariation(activeVariations[0]);
            }
        } catch (error: any) {
            console.error('Failed to fetch JAMB service:', error);
            toast.error(error.message || 'Failed to load JAMB service');
            router.push('/jamb-pin');
        } finally {
            setLoading(false);
        }
    };

    const handleVariationChange = (variationCode: string) => {
        const variation = variations.find(v => v.variationCode === variationCode);
        if (variation) {
            setSelectedVariation(variation);
            setCurrentStep('details');
        }
    };

    const handleNextStep = () => {
        if (currentStep === 'select' && selectedVariation) {
            setCurrentStep('details');
        } else if (currentStep === 'details') {
            setCurrentStep('payment');
        }
    };

    const handleBackStep = () => {
        if (currentStep === 'details') {
            setCurrentStep('select');
        } else if (currentStep === 'payment') {
            setCurrentStep('details');
        }
    };

    const calculateTotal = () => {
        return selectedVariation?.sellingPrice || 0;
    };

    const totalAmount = calculateTotal();

    // Step configuration
    const steps: Array<{
        id: CheckoutStep;
        title: string;
        description: string;
        icon: LucideIcon;
    }> = [
            {
                id: 'select',
                title: 'Select PIN',
                description: 'Choose your JAMB PIN type',
                icon: GraduationCap,
            },
            {
                id: 'details',
                title: 'Details',
                description: 'Provide your information',
                icon: User,
            },
            {
                id: 'payment',
                title: 'Payment',
                description: 'Complete your purchase',
                icon: CardIcon,
            },
        ];

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-gray-600">Loading checkout...</p>
                </div>
            </div>
        );
    }

    if (!jambService) {
        return (
            <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center">
                <div className="text-center">
                    <p className="text-gray-600 mb-4">Service not available</p>
                    <Button onClick={() => router.push('/jamb-pin')}>
                        Back to JAMB PIN
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
            <Navbar />

            <div className="container mx-auto px-4 py-8 max-w-6xl">
                {/* Header */}
                <div className="mb-8">
                    <Button
                        variant="ghost"
                        onClick={() => router.push('/jamb-pin')}
                        className="mb-6 hover:bg-blue-50"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to JAMB PINs
                    </Button>

                    <div className="text-center mb-8">
                        <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-r from-blue-500 to-indigo-600 mb-4">
                            <GraduationCap className="h-8 w-8 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            Complete Your Purchase
                        </h1>
                        <p className="text-gray-600">
                            Follow these simple steps to get your JAMB PIN
                        </p>
                    </div>
                </div>

                {/* Step Progress Bar */}
                <div className="mb-10">
                    <div className="flex items-center justify-between relative">
                        {/* Progress line */}
                        <div className="absolute left-0 right-0 top-1/2 h-0.5 bg-gray-200 -translate-y-1/2 z-0" />
                        <div
                            className="absolute left-0 top-1/2 h-0.5 bg-gradient-to-r from-blue-500 to-indigo-600 -translate-y-1/2 z-0 transition-all duration-300"
                            style={{
                                width: currentStep === 'select' ? '0%' :
                                    currentStep === 'details' ? '50%' : '100%'
                            }}
                        />

                        {steps.map((step, index) => {
                            const stepIndex = steps.findIndex(s => s.id === currentStep);
                            const isCompleted = index < stepIndex;
                            const isCurrent = index === stepIndex;
                            const isFuture = index > stepIndex;

                            return (
                                <div key={step.id} className="relative z-10">
                                    <div className="flex flex-col items-center">
                                        <div
                                            className={cn(
                                                "w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-300",
                                                isCurrent && "bg-white border-blue-500 shadow-lg shadow-blue-200",
                                                isCompleted && "bg-gradient-to-r from-blue-500 to-indigo-600 border-blue-500",
                                                isFuture && "bg-white border-gray-300"
                                            )}
                                        >
                                            {isCompleted ? (
                                                <Check className="h-5 w-5 text-white" />
                                            ) : (
                                                <step.icon className={cn(
                                                    "h-5 w-5",
                                                    isCurrent ? "text-blue-600" : "text-gray-400"
                                                )} />
                                            )}
                                        </div>
                                        <div className="mt-3 text-center">
                                            <p className={cn(
                                                "text-sm font-medium",
                                                isCurrent ? "text-blue-600" :
                                                    isCompleted ? "text-gray-900" : "text-gray-500"
                                            )}>
                                                {step.title}
                                            </p>
                                            <p className="text-xs text-gray-500 mt-1">
                                                {step.description}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Left Column - Main Content */}
                    <div className="lg:col-span-2 space-y-8">
                        {/* Step 1: Select PIN */}
                        {currentStep === 'select' && (
                            <Card className="border-2 border-blue-100 shadow-lg">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-2xl font-bold text-gray-900">
                                        Select Your JAMB PIN
                                    </CardTitle>
                                    <CardDescription>
                                        Choose from available JAMB PIN options
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {variations.map(variation => {
                                            const isSelected = selectedVariation?.variationCode === variation.variationCode;

                                            return (
                                                <div
                                                    key={variation.variationCode}
                                                    className={cn(
                                                        "border-2 rounded-xl p-5 cursor-pointer transition-all duration-300",
                                                        isSelected
                                                            ? "border-blue-500 bg-gradient-to-br from-blue-50 to-white shadow-lg shadow-blue-100"
                                                            : "border-gray-200 hover:border-blue-300 hover:shadow-md bg-white"
                                                    )}
                                                    onClick={() => handleVariationChange(variation.variationCode)}
                                                >
                                                    <div className="flex items-start justify-between mb-3">
                                                        <div>
                                                            <h3 className="text-lg font-bold text-gray-900">{variation.name}</h3>
                                                            <p className="text-sm text-gray-600">JAMB Registration PIN</p>
                                                        </div>
                                                        {isSelected && (
                                                            <div className="p-2 bg-blue-100 rounded-full">
                                                                <Check className="h-4 w-4 text-blue-600" />
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="mb-4">
                                                        <div className="text-3xl font-bold text-blue-600 mb-2">
                                                            ₦{variation.sellingPrice.toLocaleString()}
                                                        </div>

                                                        {/* Price breakdown for JAMB */}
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
                                                            </div>
                                                        )}
                                                    </div>

                                                    <div className="space-y-2">
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <Zap className="h-4 w-4 text-green-500" />
                                                            <span>Instant Delivery</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <Shield className="h-4 w-4 text-blue-500" />
                                                            <span>100% Official</span>
                                                        </div>
                                                        <div className="flex items-center gap-2 text-sm">
                                                            <CheckCircle className="h-4 w-4 text-green-500" />
                                                            <span>Profile Verification</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="mt-8 pt-6 border-t">
                                        <Button
                                            className="w-full py-6 text-lg font-semibold"
                                            onClick={handleNextStep}
                                            disabled={!selectedVariation}
                                        >
                                            Continue with {selectedVariation?.name || 'Selected PIN'}
                                            <ChevronRight className="ml-2 h-5 w-5" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Step 2: Details */}
                        {currentStep === 'details' && (
                            <Card className="border-2 border-blue-100 shadow-lg">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-2xl font-bold text-gray-900">
                                                Provide Your Details
                                            </CardTitle>
                                            <CardDescription>
                                                Enter your information for JAMB verification
                                            </CardDescription>
                                        </div>
                                        <Badge className="bg-blue-100 text-blue-800">
                                            Step 2 of 3
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-6">
                                        {/* Selected PIN Summary */}
                                        {selectedVariation && (
                                            <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl border border-blue-200">
                                                <div className="flex items-center justify-between">
                                                    <div>
                                                        <p className="font-medium text-gray-900">Selected PIN</p>
                                                        <p className="text-sm text-gray-600">{selectedVariation.name}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <p className="text-lg font-bold text-blue-600">
                                                            ₦{selectedVariation.sellingPrice.toLocaleString()}
                                                        </p>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() => setCurrentStep('select')}
                                                            className="text-xs mt-1"
                                                        >
                                                            Change
                                                        </Button>
                                                    </div>
                                                </div>
                                            </div>
                                        )}

                                        {/* Basic Form Fields */}
                                        <div className="space-y-4">
                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    JAMB Profile Code <span className="text-red-500">*</span>
                                                </label>
                                                <div className="relative">
                                                    <input
                                                        type="text"
                                                        placeholder="Enter your JAMB Profile Code"
                                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                                    />
                                                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                                                            Required
                                                        </Badge>
                                                    </div>
                                                </div>
                                                <p className="text-xs text-gray-500 mt-2">
                                                    10-digit code from JAMB via SMS
                                                </p>
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Full Name
                                                    </label>
                                                    <input
                                                        type="text"
                                                        placeholder="Enter your full name"
                                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                                    />
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-2">
                                                        Phone Number <span className="text-red-500">*</span>
                                                    </label>
                                                    <input
                                                        type="tel"
                                                        placeholder="08012345678"
                                                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                                    />
                                                </div>
                                            </div>

                                            <div>
                                                <label className="block text-sm font-medium text-gray-700 mb-2">
                                                    Email Address
                                                </label>
                                                <input
                                                    type="email"
                                                    placeholder="your@email.com"
                                                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                                                />
                                                <p className="text-xs text-gray-500 mt-2">
                                                    For receipt and backup delivery
                                                </p>
                                            </div>
                                        </div>

                                        {/* Navigation */}
                                        <div className="flex gap-4 pt-6 border-t">
                                            <Button
                                                type="button"
                                                variant="outline"
                                                onClick={handleBackStep}
                                                className="flex-1 py-3"
                                            >
                                                Back
                                            </Button>
                                            <Button
                                                type="button"
                                                onClick={handleNextStep}
                                                className="flex-1 py-3 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                                            >
                                                Continue to Payment
                                                <ChevronRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* Step 3: Payment */}
                        {currentStep === 'payment' && (
                            <Card className="border-2 border-blue-100 shadow-lg">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="text-2xl font-bold text-gray-900">
                                                Complete Payment
                                            </CardTitle>
                                            <CardDescription>
                                                Choose your payment method and complete purchase
                                            </CardDescription>
                                        </div>
                                        <Badge className="bg-blue-100 text-blue-800">
                                            Step 3 of 3
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <JambPurchaseForm
                                        service={jambService}
                                        variation={selectedVariation}
                                    />
                                </CardContent>
                            </Card>
                        )}
                    </div>

                    {/* Right Column - Summary */}
                    <div className="space-y-6">
                        {/* Order Summary Card */}
                        <Card className="border-2 border-blue-100 shadow-lg">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2">
                                    <Settings className="h-5 w-5 text-blue-600" />
                                    Order Summary
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {selectedVariation ? (
                                    <div className="space-y-4">
                                        <div className="flex items-center gap-3">
                                            <div className="p-2 bg-blue-100 rounded-lg">
                                                <GraduationCap className="h-5 w-5 text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-medium">{selectedVariation.name}</p>
                                                <p className="text-sm text-gray-600">JAMB Registration PIN</p>
                                            </div>
                                            <Badge className="bg-green-100 text-green-800">
                                                1 PIN
                                            </Badge>
                                        </div>

                                        <Separator />

                                        <div className="space-y-2">
                                            {selectedVariation.aggregatorPrice && (
                                                <>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600">JAMB Official Price:</span>
                                                        <span className="font-medium">₦{selectedVariation.aggregatorPrice.toLocaleString()}</span>
                                                    </div>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600">Service Fee:</span>
                                                        <span className="font-medium">
                                                            ₦{(selectedVariation.sellingPrice - selectedVariation.aggregatorPrice).toLocaleString()}
                                                        </span>
                                                    </div>
                                                </>
                                            )}

                                            <Separator />

                                            <div className="flex justify-between text-lg font-bold">
                                                <span>Total Amount</span>
                                                <span className="text-blue-600">₦{totalAmount.toLocaleString()}</span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-8">
                                        <GraduationCap className="h-12 w-12 mx-auto text-gray-300 mb-3" />
                                        <p className="text-gray-600">Select a PIN to see order details</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Auth Status Card */}
                        <Card className={cn(
                            "border-2 shadow-lg",
                            isAuthenticated
                                ? "border-green-100 bg-gradient-to-br from-green-50 to-white"
                                : "border-yellow-100 bg-gradient-to-br from-yellow-50 to-white"
                        )}>
                            <CardContent className="p-5">
                                <div className="flex items-start gap-3">
                                    <div className={cn(
                                        "p-2 rounded-lg",
                                        isAuthenticated ? "bg-green-100" : "bg-yellow-100"
                                    )}>
                                        {isAuthenticated ? (
                                            <CheckCircle className="h-5 w-5 text-green-600" />
                                        ) : (
                                            <Info className="h-5 w-5 text-yellow-600" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-sm mb-1">
                                            {isAuthenticated ? 'Welcome back!' : 'Guest Purchase'}
                                        </h3>
                                        <p className="text-xs text-gray-600 mb-3">
                                            {isAuthenticated
                                                ? 'You can pay with wallet or card'
                                                : 'Pay with card only. Login for wallet options.'}
                                        </p>
                                        <div className="flex gap-2">
                                            {isAuthenticated ? (
                                                <>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-xs"
                                                        onClick={() => router.push('/dashboard/wallet')}
                                                    >
                                                        View Wallet
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-xs"
                                                        onClick={() => router.push('/dashboard/profile')}
                                                    >
                                                        Profile
                                                    </Button>
                                                </>
                                            ) : (
                                                <>
                                                    <Button
                                                        size="sm"
                                                        className="text-xs flex-1"
                                                        onClick={() => const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
)}
                                                    >
                                                        Login
                                                    </Button>
                                                    <Button
                                                        variant="outline"
                                                        size="sm"
                                                        className="text-xs flex-1"
                                                        onClick={() => router.push('/register')}
                                                    >
                                                        Register
                                                    </Button>
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Guarantees Card */}
                        <Card className="border-2 border-purple-100 shadow-lg">
                            <CardContent className="p-5">
                                <h3 className="font-bold text-sm mb-3 flex items-center gap-2">
                                    <Shield className="h-4 w-4 text-purple-600" />
                                    Purchase Guarantees
                                </h3>
                                <div className="space-y-3">
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-green-100 rounded">
                                            <Zap className="h-3.5 w-3.5 text-green-600" />
                                        </div>
                                        <span className="text-xs font-medium">Instant Delivery</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-blue-100 rounded">
                                            <CheckCircle className="h-3.5 w-3.5 text-blue-600" />
                                        </div>
                                        <span className="text-xs font-medium">100% Official JAMB PIN</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-purple-100 rounded">
                                            <Shield className="h-3.5 w-3.5 text-purple-600" />
                                        </div>
                                        <span className="text-xs font-medium">Secure Payment</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <div className="p-1.5 bg-orange-100 rounded">
                                            <User className="h-3.5 w-3.5 text-orange-600" />
                                        </div>
                                        <span className="text-xs font-medium">24/7 Support</span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Need Help Card */}
                        <Card className="border-2 border-blue-100 bg-gradient-to-br from-blue-50 to-white shadow-lg">
                            <CardContent className="p-5 text-center">
                                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 mb-3">
                                    <Info className="h-5 w-5 text-blue-600" />
                                </div>
                                <h3 className="font-bold text-sm mb-2">Need Help?</h3>
                                <p className="text-xs text-gray-600 mb-4">
                                    Our support team is here to help you
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full text-xs"
                                    onClick={() => router.push('/support')}
                                >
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

export default function CheckoutPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-gradient-to-b from-blue-50 to-white flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-primary" />
                    <p className="text-gray-600">Loading checkout page...</p>
                </div>
            </div>
        }>
            <CheckoutPageContent />
        </Suspense>
    );
}
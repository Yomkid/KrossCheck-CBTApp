// app/jamb/checkout/page.tsx - FIXED VERSION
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
    Check,
    ChevronRight,
    FileText,
    CreditCard as CardIcon,
    LucideIcon,
    User,
    Search
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Navbar } from '@/components/landing/Navbar';
import { FindPurchaseSearch } from '@/components/FindPurchaseReceipt';
import { ReceiptSearchModal } from '@/components/receipt/ReceiptSearchModal';

// 3 SIMPLE STEPS: Select → Review → Purchase
type CheckoutStep = 'select' | 'review' | 'purchase';

function CheckoutPageContent() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { user } = useAuth();
    const isAuthenticated = !!user;

    const [jambService, setJambService] = useState<any>(null);
    const [variations, setVariations] = useState<any[]>([]);
    const [selectedVariation, setSelectedVariation] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [currentStep, setCurrentStep] = useState<CheckoutStep>('select');

    useEffect(() => {
        fetchServiceData();
    }, []);

    useEffect(() => {
        const variationCode = searchParams.get('variation');
        if (variationCode && variations.length > 0) {
            const variation = variations.find(v => v.variationCode === variationCode);
            if (variation) {
                setSelectedVariation(variation);
                setCurrentStep('review');
            }
        }
    }, [searchParams, variations]);

    const fetchServiceData = async () => {
        try {
            setLoading(true);
            const allServices = await servicesService.getMarketplaceServices();
            const serviceData = allServices.find(s => s.code === 'JAMB');

            if (!serviceData?.isActive) {
                toast.error('JAMB PIN service is currently unavailable');
                router.push('/jamb');
                return;
            }

            const activeVariations = serviceData.variations?.filter(v => v.isActive) || [];
            if (activeVariations.length === 0) {
                toast.error('No JAMB PIN options available');
                router.push('/jamb');
                return;
            }

            setJambService(serviceData);
            setVariations(activeVariations);
        } catch (error: any) {
            console.error('Failed to fetch JAMB service:', error);
            toast.error('Failed to load JAMB service');
            router.push('/jamb');
        } finally {
            setLoading(false);
        }
    };

    const handleVariationSelect = (variation: any) => {
        setSelectedVariation(variation);
        setCurrentStep('review');
    };

    const totalAmount = selectedVariation?.sellingPrice || 0;

    // Get service icon
    const ServiceIcon = jambService ? servicesService.getServiceIcon(jambService.code) : GraduationCap;

    const steps: Array<{
        id: CheckoutStep;
        title: string;
        description: string;
        icon: LucideIcon;
    }> = [
            {
                id: 'select',
                title: 'Select PIN',
                description: 'Choose your option',
                icon: GraduationCap,
            },
            {
                id: 'review',
                title: 'Review',
                description: 'Check your selection',
                icon: FileText,
            },
            {
                id: 'purchase',
                title: 'Purchase',
                description: 'Complete payment',
                icon: CardIcon,
            },
        ];

    if (loading) {
        return (
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-blue-600" />
                    <p className="text-gray-600 font-medium">Loading checkout...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
            <Navbar />

            <div className="container mx-auto px-4 py-8 max-w-7xl">
                {/* Header */}
                <div className="mb-8">
                    <Button
                        variant="ghost"
                        onClick={() => router.push('/jamb')}
                        className="mb-6 hover:bg-white/60 backdrop-blur-sm"
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />
                        Back to JAMB PINs
                    </Button>

                    <div className="flex items-center gap-4 mb-3">
                        <div className="flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 shadow-lg flex-shrink-0">
                            <ServiceIcon className="h-7 w-7 text-white" />
                           
                        </div>
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">
                                {jambService?.name || 'JAMB PIN'}
                            </h1>
                            <p className="text-gray-600 text-sm mt-1">
                                Simple, secure, and instant delivery
                            </p>
                        </div>

                        <ReceiptSearchModal>
                            <Button variant="outline">
                                <Search className="mr-2 h-4 w-4" />
                                Find Receipt
                            </Button>
                        </ReceiptSearchModal>
                    </div>

                </div>

                {/* Progress Bar */}
                <div className="mb-12 max-w-3xl mx-auto">
                    <div className="flex items-center justify-between relative">
                        <div className="absolute left-0 right-0 top-6 h-1 bg-gray-200 rounded-full" />
                        <div
                            className="absolute left-0 top-6 h-1 bg-gradient-to-r from-blue-600 to-indigo-600 rounded-full transition-all duration-500"
                            style={{
                                width: currentStep === 'select' ? '0%' :
                                    currentStep === 'review' ? '50%' : '100%'
                            }}
                        />

                        {steps.map((step, index) => {
                            const stepIndex = steps.findIndex(s => s.id === currentStep);
                            const isCompleted = index < stepIndex;
                            const isCurrent = index === stepIndex;

                            return (
                                <div key={step.id} className="relative z-10 flex flex-col items-center">
                                    <div
                                        className={cn(
                                            "w-12 h-12 rounded-full flex items-center justify-center border-4 transition-all duration-300",
                                            isCurrent && "bg-white border-blue-600 scale-110 shadow-lg",
                                            isCompleted && "bg-gradient-to-br from-blue-600 to-indigo-600 border-blue-600",
                                            !isCurrent && !isCompleted && "bg-white border-gray-300"
                                        )}
                                    >
                                        {isCompleted ? (
                                            <Check className="h-6 w-6 text-white" />
                                        ) : (
                                            <step.icon className={cn(
                                                "h-5 w-5",
                                                isCurrent ? "text-blue-600" : "text-gray-400"
                                            )} />
                                        )}
                                    </div>
                                    <div className="mt-3 text-center min-w-[90px]">
                                        <p className={cn(
                                            "text-sm font-semibold",
                                            isCurrent ? "text-blue-600" :
                                                isCompleted ? "text-gray-900" : "text-gray-500"
                                        )}>
                                            {step.title}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5 hidden sm:block">
                                            {step.description}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Main Content */}
                    <div className="lg:col-span-2">
                        {/* STEP 1: SELECT PIN */}
                        {currentStep === 'select' && (
                            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                                <CardHeader className="pb-4">
                                    <CardTitle className="text-xl">Select Your JAMB PIN</CardTitle>
                                    <CardDescription>
                                        Choose the PIN type you need
                                    </CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-3">
                                        {variations.map(variation => {
                                            const isSelected = selectedVariation?.variationCode === variation.variationCode;
                                            const officialPrice = variation.aggregatorPrice || variation.sellingPrice;
                                            const serviceFee = variation.sellingPrice - officialPrice;

                                            return (
                                                <button
                                                    key={variation.variationCode}
                                                    onClick={() => handleVariationSelect(variation)}
                                                    className={cn(
                                                        "relative border-2 rounded-lg p-4 w-full transition-all text-left",
                                                        "hover:shadow-md hover:-translate-y-0.5",
                                                        isSelected
                                                            ? "border-blue-600 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-sm"
                                                            : "border-gray-200 hover:border-blue-300 bg-white"
                                                    )}
                                                >
                                                    {isSelected && (
                                                        <div className="absolute -top-2 -right-2 p-1 bg-blue-600 rounded-full">
                                                            <Check className="h-3 w-3 text-white" />
                                                        </div>
                                                    )}

                                                    <div className="flex items-center gap-3">
                                                        <div className={cn(
                                                            "p-2.5 rounded-lg flex-shrink-0",
                                                            isSelected
                                                                ? "bg-gradient-to-br from-blue-600 to-indigo-600"
                                                                : "bg-gradient-to-br from-blue-100 to-indigo-100"
                                                        )}>
                                                            <ServiceIcon className={cn(
                                                                "h-5 w-5",
                                                                isSelected ? "text-white" : "text-blue-600"
                                                            )} />
                                                        </div>

                                                        <div className="flex-1">
                                                            <div className="flex items-center gap-2 mb-1">
                                                                <h3 className="font-bold text-gray-900">
                                                                    {variation.name}
                                                                </h3>
                                                                <Badge variant="secondary" className="text-xs px-2 py-0">
                                                                    Available
                                                                </Badge>
                                                            </div>
                                                            <div className="text-xl font-bold text-blue-600">
                                                                ₦{variation.sellingPrice.toLocaleString()}
                                                            </div>
                                                            {serviceFee > 0 && (
                                                                <p className="text-xs text-gray-500 mt-0.5">
                                                                    Service fee may apply
                                                                </p>
                                                            )}
                                                        </div>

                                                        <ChevronRight className={cn(
                                                            "h-5 w-5 flex-shrink-0",
                                                            isSelected ? "text-blue-600" : "text-gray-400"
                                                        )} />
                                                    </div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* STEP 2: REVIEW */}
                        {currentStep === 'review' && selectedVariation && (
                            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <CardTitle className="text-xl">Review Your Order</CardTitle>
                                        <Badge className="bg-blue-100 text-blue-800 text-xs">
                                            Step 2 of 3
                                        </Badge>
                                    </div>
                                    <CardDescription>
                                        Verify your selection before proceeding
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Selected PIN */}
                                    <div className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border-2 border-blue-100">
                                        <div className="flex items-start gap-3">
                                            <div className="p-2.5 bg-white rounded-lg shadow-sm">
                                                <ServiceIcon className="h-5 w-5 text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className="font-bold text-gray-900">
                                                        {selectedVariation.name}
                                                    </h3>
                                                    <Badge variant="secondary" className="text-xs px-2 py-0">
                                                        Available
                                                    </Badge>
                                                </div>
                                                <p className="text-sm text-gray-600 mb-2">
                                                    JAMB Registration PIN
                                                </p>
                                                <div className="text-2xl font-bold text-blue-600">
                                                    ₦{selectedVariation.sellingPrice.toLocaleString()}
                                                </div>
                                            </div>
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setCurrentStep('select')}
                                                className="text-blue-600 text-xs"
                                            >
                                                Change
                                            </Button>
                                        </div>
                                    </div>

                                    {/* Price Breakdown */}
                                    {selectedVariation.aggregatorPrice && (
                                        <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
                                            <h4 className="font-semibold text-gray-900 text-sm">Price Breakdown</h4>
                                            <div className="space-y-2">
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-600">Official JAMB Price:</span>
                                                    <span className="font-medium">
                                                        ₦{selectedVariation.aggregatorPrice.toLocaleString()}
                                                    </span>
                                                </div>
                                                <div className="flex justify-between text-sm">
                                                    <span className="text-gray-600">Service Fee:</span>
                                                    <span className="font-medium">
                                                        ₦{(selectedVariation.sellingPrice - selectedVariation.aggregatorPrice).toLocaleString()}
                                                    </span>
                                                </div>
                                                <Separator />
                                                <div className="flex justify-between text-base font-bold">
                                                    <span>Total Amount:</span>
                                                    <span className="text-blue-600">
                                                        ₦{selectedVariation.sellingPrice.toLocaleString()}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    {/* What's Included */}
                                    <div className="space-y-3">
                                        <h4 className="font-semibold text-gray-900 text-sm">What's Included</h4>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                            {[
                                                { icon: Zap, text: 'Instant Delivery', color: 'green' },
                                                { icon: Shield, text: '100% Official PIN', color: 'blue' },
                                                { icon: CheckCircle, text: 'Profile Verification', color: 'purple' },
                                                { icon: User, text: '24/7 Support', color: 'orange' }
                                            ].map((item, idx) => (
                                                <div key={idx} className="flex items-center gap-2 text-sm">
                                                    <div className={cn(
                                                        "p-1.5 rounded",
                                                        item.color === 'green' && "bg-green-100",
                                                        item.color === 'blue' && "bg-blue-100",
                                                        item.color === 'purple' && "bg-purple-100",
                                                        item.color === 'orange' && "bg-orange-100"
                                                    )}>
                                                        <item.icon className={cn(
                                                            "h-3.5 w-3.5",
                                                            item.color === 'green' && "text-green-600",
                                                            item.color === 'blue' && "text-blue-600",
                                                            item.color === 'purple' && "text-purple-600",
                                                            item.color === 'orange' && "text-orange-600"
                                                        )} />
                                                    </div>
                                                    <span className="font-medium text-gray-700">{item.text}</span>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Navigation */}
                                    <div className="flex gap-3 pt-4">
                                        <Button
                                            variant="outline"
                                            onClick={() => setCurrentStep('select')}
                                            className="flex-1"
                                        >
                                            Back
                                        </Button>
                                        <Button
                                            onClick={() => setCurrentStep('purchase')}
                                            className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
                                        >
                                            Proceed to Purchase
                                            <ChevronRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        )}

                        {/* STEP 3: PURCHASE */}
                        {currentStep === 'purchase' && (
                            <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm">
                                <CardHeader className="pb-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <CardTitle className="text-xl">Complete Purchase</CardTitle>
                                        <Badge className="bg-green-100 text-green-800 text-xs">
                                            Final Step
                                        </Badge>
                                    </div>
                                    <CardDescription>
                                        Verify your JAMB profile and complete payment
                                    </CardDescription>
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

                    {/* Sidebar */}
                    <div className="space-y-6">
                        {/* Order Summary */}
                        <Card className="border-0 shadow-xl bg-white/80 backdrop-blur-sm sticky top-8">
                            <CardHeader className="pb-3">
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <FileText className="h-4 w-4 text-blue-600" />
                                    Order Summary
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                {selectedVariation ? (
                                    <div className="space-y-3">
                                        <div className="flex items-center gap-2.5">
                                            <div className="p-2 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-lg">
                                                <ServiceIcon className="h-4 w-4 text-blue-600" />
                                            </div>
                                            <div className="flex-1">
                                                <p className="font-semibold text-gray-900 text-sm">
                                                    {selectedVariation.name}
                                                </p>
                                                <p className="text-xs text-gray-600">JAMB PIN</p>
                                            </div>
                                        </div>

                                        <Separator />

                                        <div className="space-y-2">
                                            {selectedVariation.aggregatorPrice && (
                                                <>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600">Official Price:</span>
                                                        <span className="font-semibold">
                                                            ₦{selectedVariation.aggregatorPrice.toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <div className="flex justify-between text-sm">
                                                        <span className="text-gray-600">Service Fee:</span>
                                                        <span className="font-semibold">
                                                            ₦{(selectedVariation.sellingPrice - selectedVariation.aggregatorPrice).toLocaleString()}
                                                        </span>
                                                    </div>
                                                    <Separator />
                                                </>
                                            )}

                                            <div className="flex justify-between items-center pt-1">
                                                <span className="font-bold text-gray-900 text-sm">Total</span>
                                                <span className="text-xl font-bold text-blue-600">
                                                    ₦{totalAmount.toLocaleString()}
                                                </span>
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className="text-center py-6">
                                        <ServiceIcon className="h-10 w-10 mx-auto text-gray-300 mb-2" />
                                        <p className="text-gray-500 text-xs">Select a PIN to continue</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        {/* Auth Status */}
                        <Card className={cn(
                            "border-0 shadow-xl",
                            isAuthenticated
                                ? "bg-gradient-to-br from-green-50 to-emerald-50"
                                : "bg-gradient-to-br from-amber-50 to-yellow-50"
                        )}>
                            <CardContent className="p-4">
                                <div className="flex items-start gap-2.5">
                                    <div className={cn(
                                        "p-1.5 rounded-lg",
                                        isAuthenticated ? "bg-green-100" : "bg-amber-100"
                                    )}>
                                        {isAuthenticated ? (
                                            <CheckCircle className="h-4 w-4 text-green-600" />
                                        ) : (
                                            <Info className="h-4 w-4 text-amber-600" />
                                        )}
                                    </div>
                                    <div className="flex-1">
                                        <h3 className="font-bold text-xs mb-1">
                                            {isAuthenticated ? 'Logged In' : 'Guest Checkout'}
                                        </h3>
                                        <p className="text-xs text-gray-600 mb-2">
                                            {isAuthenticated
                                                ? 'Pay with wallet or card'
                                                : 'Card payment only'}
                                        </p>
                                        {!isAuthenticated && (
                                            <div className="flex gap-2">
                                                <Button
                                                    size="sm"
                                                    className="text-xs flex-1 h-7"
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
                                                    className="text-xs flex-1 h-7"
                                                    onClick={() => router.push('/register')}
                                                >
                                                    Register
                                                </Button>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Security Features */}
                        <Card className="border-0 shadow-xl bg-gradient-to-br from-purple-50 to-pink-50">
                            <CardContent className="p-4">
                                <h3 className="font-bold text-xs mb-3 flex items-center gap-2">
                                    <Shield className="h-3.5 w-3.5 text-purple-600" />
                                    Why Choose Us
                                </h3>
                                <div className="space-y-2.5">
                                    {[
                                        { icon: Zap, text: 'Instant Delivery', color: 'green' },
                                        { icon: CheckCircle, text: '100% Official', color: 'blue' },
                                        { icon: Shield, text: 'Secure Payment', color: 'purple' },
                                        { icon: User, text: '24/7 Support', color: 'orange' }
                                    ].map((item, idx) => (
                                        <div key={idx} className="flex items-center gap-2">
                                            <div className={cn(
                                                "p-1 rounded",
                                                item.color === 'green' && "bg-green-100",
                                                item.color === 'blue' && "bg-blue-100",
                                                item.color === 'purple' && "bg-purple-100",
                                                item.color === 'orange' && "bg-orange-100"
                                            )}>
                                                <item.icon className={cn(
                                                    "h-3 w-3",
                                                    item.color === 'green' && "text-green-600",
                                                    item.color === 'blue' && "text-blue-600",
                                                    item.color === 'purple' && "text-purple-600",
                                                    item.color === 'orange' && "text-orange-600"
                                                )} />
                                            </div>
                                            <span className="text-xs font-medium text-gray-700">{item.text}</span>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>

                        {/* Help */}
                        <Card className="border-0 shadow-xl bg-gradient-to-br from-blue-50 to-indigo-50">
                            <CardContent className="p-4 text-center">
                                <div className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-100 mb-2">
                                    <Info className="h-4 w-4 text-blue-600" />
                                </div>
                                <h3 className="font-bold text-xs mb-1.5">Need Help?</h3>
                                <p className="text-xs text-gray-600 mb-3">
                                    We're here 24/7
                                </p>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    className="w-full text-xs h-7"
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
            <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
                <div className="text-center">
                    <Loader2 className="h-10 w-10 animate-spin mx-auto mb-4 text-blue-600" />
                    <p className="text-gray-600 font-medium">Loading checkout...</p>
                </div>
            </div>
        }>
            <CheckoutPageContent />
        </Suspense>
    );
}
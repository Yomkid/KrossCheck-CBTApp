// src/app/(dashboard)/services/components/PurchaseForm.tsx - FIXED ERROR HANDLING
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/system/switch';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { servicesService } from '@/lib/services/services.service';
import type {
  PublicServiceProduct,
  PublicServiceVariation,
  PurchaseServiceDto,
  GuestPurchaseDto,
} from '@/lib/types/services';
import { walletService } from '@/lib/services/wallet.service';
import { useAuth } from '@/contexts/AuthContext';
import {
  Loader2,
  User,
  Mail,
  Phone,
  CreditCard,
  Wallet,
  Info,
  AlertCircle,
  CheckCircle,
  Shield,
  Lock,
  AlertTriangle,
  RefreshCw,
  Package,
  ChevronLeft,
  ChevronRight,
  Check,
  Minus,
  Plus
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/system/separator';
import { Badge } from '@/components/ui/badge';

interface PurchaseFormProps {
  service: PublicServiceProduct;
  variation: PublicServiceVariation;
  onSubmit: (data: PurchaseServiceDto | GuestPurchaseDto) => Promise<void>;
  onStepChange: (step: 'details' | 'customer' | 'payment' | 'verification') => void;
  currentStep: 'details' | 'customer' | 'payment' | 'verification';
  isGuest?: boolean;
  isAgent?: boolean;
  walletBalance?: number | null;
  canUseWallet?: boolean;
}

// Storage keys
const getStorageKey = {
  formData: (serviceId: string, variationCode: string) =>
    `purchase_form_${serviceId}_${variationCode}`,
  verification: (profileId: string) =>
    `jamb_verification_${profileId}`,
};

export function PurchaseForm({
  service,
  variation,
  onSubmit,
  onStepChange,
  currentStep,
  isGuest = false,
  isAgent = false,
  walletBalance = null,
  canUseWallet = false
}: PurchaseFormProps) {
  const { user } = useAuth();

  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // JAMB verification state - PERSISTENT
  const [profileVerified, setProfileVerified] = useState(false);
  const [verificationData, setVerificationData] = useState<any>(null);
  const [usageWarning, setUsageWarning] = useState<any>(null);

  // Form state - PERSISTENT
  const [formData, setFormData] = useState<PurchaseServiceDto | GuestPurchaseDto>({
    service: service.code,
    variationCode: variation.variationCode,
    phone: '',
    email: '',
    profileId: '',
    payWithWallet: !isGuest,
    quantity: 1,
    customerName: '',
    ...(isAgent && { agentId: user?.id || '' }),
  });

  const [useMyInfo, setUseMyInfo] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);

  const isJAMB = service.code === 'JAMB';
  const supportsMultipleQuantity = ['WAEC', 'NECO', 'NABTEB'].includes(service.code);
  const quantity = isJAMB ? 1 : (formData.quantity || 1);
  const totalAmount = variation.sellingPrice * quantity;

  // ============= LOAD SAVED DATA ON MOUNT =============
  useEffect(() => {
    const storageKey = getStorageKey.formData(service.id, variation.variationCode);
    const saved = localStorage.getItem(storageKey);

    if (saved) {
      try {
        const data = JSON.parse(saved);
        console.log('📥 Restoring form data:', data);

        setFormData(prev => ({ ...prev, ...data }));

        // For JAMB: Restore verification if exists
        if (data.profileId && isJAMB) {
          const verifyKey = getStorageKey.verification(data.profileId);
          const savedVerify = localStorage.getItem(verifyKey);

          if (savedVerify) {
            const verifyData = JSON.parse(savedVerify);
            console.log('✅ Restoring verification:', verifyData);

            setProfileVerified(true);
            setVerificationData(verifyData);

            if (verifyData.customerName || verifyData.phone) {
              setFormData(prev => ({
                ...prev,
                customerName: verifyData.customerName || prev.customerName,
                phone: verifyData.phone || prev.phone,
              }));
            }
          }
        }
      } catch (e) {
        console.error('Failed to restore data:', e);
      }
    }
  }, [service.id, variation.variationCode, isJAMB]);

  // ============= AUTO-SAVE ON CHANGE =============
  useEffect(() => {
    if (currentStep !== 'details') {
      const storageKey = getStorageKey.formData(service.id, variation.variationCode);
      const saveData = {
        phone: formData.phone,
        email: formData.email,
        profileId: formData.profileId,
        customerName: formData.customerName,
        quantity: formData.quantity,
      };

      localStorage.setItem(storageKey, JSON.stringify(saveData));
    }
  }, [formData, service.id, variation.variationCode, currentStep]);

  // Auto-fill user info for non-JAMB services
  useEffect(() => {
    if (!isGuest && user && !isJAMB && !formData.phone) {
      setFormData(prev => ({
        ...prev,
        email: user.email || prev.email,
        phone: user.phone || prev.phone,
        customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || prev.customerName,
      }));
      setUseMyInfo(true);
    }
  }, [isGuest, user, isJAMB]);

  // ============= VALIDATION =============
  const validateStep = (step: string): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 'customer') {
      // JAMB: Must verify first
      if (isJAMB && !profileVerified) {
        toast.error('Please verify your JAMB Profile Code first');
        return false;
      }

      // Phone
      const phoneValidation = servicesService.validatePhoneNumber(formData.phone || '');
      if (!phoneValidation.isValid) {
        newErrors.phone = phoneValidation.message || 'Phone number is required';
      }

      // Email (optional but must be valid if provided)
      if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }

      // Quantity
      if (formData.quantity) {
        if (formData.quantity < 1) {
          newErrors.quantity = 'Quantity must be at least 1';
        }
        if (isJAMB && formData.quantity > 1) {
          newErrors.quantity = 'JAMB purchases are limited to 1';
        }
        if (!isJAMB && formData.quantity > 10) {
          newErrors.quantity = 'Maximum 10 units per transaction';
        }
      }
    }

    if (step === 'payment') {
      if (formData.payWithWallet && walletBalance !== null && totalAmount > walletBalance) {
        newErrors.payment = `Insufficient balance. Need ₦${(totalAmount - walletBalance).toLocaleString()} more.`;
      }

      if (!acceptTerms) {
        newErrors.terms = 'You must accept the terms and conditions';
      }
    }

    setErrors(newErrors);

    // Show ONLY THE FIRST error as toast
    if (Object.keys(newErrors).length > 0) {
      const firstError = Object.values(newErrors)[0];
      toast.error(firstError);
    }

    return Object.keys(newErrors).length === 0;
  };

  // ============= PROFILE VERIFICATION =============
  const handleVerifyProfile = async () => {
    if (!formData.profileId) {
      toast.error('Please enter your JAMB Profile Code');
      setErrors({ profileId: 'Profile Code is required' });
      return;
    }

    const validation = servicesService.validateProfileId(formData.profileId);
    if (!validation.isValid) {
      toast.error(validation.message || 'Invalid Profile Code');
      setErrors({ profileId: validation.message || 'Invalid format' });
      return;
    }

    setVerifying(true);
    setErrors({});

    try {
      console.log('🔍 Verifying profile:', formData.profileId);

      const verifyResult = await servicesService.verifyProfile({
        service: 'JAMB',
        profileId: formData.profileId,
        variationCode: variation.variationCode,
      });

      if (!verifyResult.valid) {
        const errorMsg = verifyResult.message || 'Verification failed';
        toast.error(errorMsg);
        setErrors({ profileId: errorMsg });
        return;
      }

      console.log('✅ Verification success:', verifyResult);

      setProfileVerified(true);
      setVerificationData(verifyResult);

      // Auto-fill
      const updates: any = {};
      if (verifyResult.customerName) updates.customerName = verifyResult.customerName;
      if (verifyResult.phone) updates.phone = verifyResult.phone;

      if (Object.keys(updates).length > 0) {
        setFormData(prev => ({ ...prev, ...updates }));
      }

      // Persist
      const verifyKey = getStorageKey.verification(formData.profileId);
      localStorage.setItem(verifyKey, JSON.stringify(verifyResult));

      toast.success('Profile verified successfully!');

      // Check usage (non-blocking)
      try {
        const usageCheck = await servicesService.checkProfileUsage(formData.profileId);
        if (usageCheck.used) {
          setUsageWarning(usageCheck);
          toast.warning(usageCheck.message, { duration: 5000 });
        }
      } catch (err) {
        console.warn('Usage check failed:', err);
      }

    } catch (error: any) {
      console.error('❌ Verification failed:', error);

      let errorMessage = 'Verification failed. Please try again.';

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.details) {
        errorMessage = error.response.data.details;
      } else if (error.message) {
        errorMessage = error.message;
      }

      toast.error(errorMessage);
      setErrors({ profileId: errorMessage });

    } finally {
      setVerifying(false);
    }
  };

  const handleClearVerification = () => {
    console.log('🔄 Clearing verification');

    setProfileVerified(false);
    setVerificationData(null);
    setUsageWarning(null);

    const currentProfileId = formData.profileId;
    setFormData(prev => ({
      ...prev,
      profileId: '',
      customerName: '',
      phone: '',
      email: ''
    }));

    if (currentProfileId) {
      localStorage.removeItem(getStorageKey.verification(currentProfileId));
    }
    localStorage.removeItem(getStorageKey.formData(service.id, variation.variationCode));
  };

  // ============= NAVIGATION =============
  const handleNext = () => {
    if (currentStep === 'customer' && validateStep('customer')) {
      if (isJAMB && formData.profileId) {
        onStepChange('verification');
      } else {
        onStepChange('payment');
      }
    } else if (currentStep === 'verification') {
      onStepChange('payment');
    }
  };

  const handleBack = () => {
    setErrors({}); // Clear errors when going back

    if (currentStep === 'payment') {
      if (isJAMB && formData.profileId) {
        onStepChange('verification');
      } else {
        onStepChange('customer');
      }
    } else if (currentStep === 'verification') {
      onStepChange('customer');
    } else if (currentStep === 'customer') {
      onStepChange('details');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep('payment')) {
      return;
    }

    setLoading(true);

    try {
      const finalData = {
        ...formData,
        phone: (formData.phone || '').replace(/\D/g, ''),
        quantity: quantity,
        callbackUrl: isGuest
          ? `${window.location.origin}/services/payment-callback`
          : `${window.location.origin}/dashboard/services/payment-callback`,
      };

      const phoneValidation = servicesService.validatePhoneNumber(finalData.phone);
      if (!phoneValidation.isValid) {
        setErrors({ phone: phoneValidation.message || 'Invalid phone' });
        toast.error(phoneValidation.message || 'Invalid phone number');
        setLoading(false);
        return;
      }

      await onSubmit(finalData);
    } catch (error: any) {
      console.error('Submit error:', error);
      toast.error(error.message || 'Failed to submit');
    } finally {
      setLoading(false);
    }
  };

  const handleUseMyInfo = (checked: boolean) => {
    setUseMyInfo(checked);
    if (checked && user) {
      if (!isJAMB || !profileVerified) {
        setFormData(prev => ({
          ...prev,
          customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || '',
          email: user.email || '',
          phone: user.phone || '',
        }));
      }
    } else {
      if (!isJAMB || !profileVerified) {
        setFormData(prev => ({
          ...prev,
          customerName: '',
          email: '',
          phone: '',
        }));
      }
    }
  };

  // ============= RENDER VERIFICATION STEP =============
  if (currentStep === 'verification') {
    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-blue-100 mb-3 sm:mb-4">
            <Shield className="h-6 w-6 sm:h-8 sm:w-8 text-blue-600" />
          </div>
          <h3 className="text-base sm:text-lg font-semibold">Verify Profile Code</h3>
          <p className="text-xs sm:text-sm text-gray-600 mt-1 sm:mt-2">
            JAMB requires profile verification for PIN purchase
          </p>
        </div>

        <Card>
          <CardContent className="p-3 sm:p-4">
            <p className="text-xs text-gray-500 mb-1">Profile Code to verify</p>
            <p className="font-mono font-bold text-base sm:text-lg">{formData.profileId}</p>
          </CardContent>
        </Card>

        <Button
          type="button"
          onClick={handleVerifyProfile}
          disabled={verifying || profileVerified}
          className="w-full"
          size="lg"
        >
          {verifying ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Verifying...
            </>
          ) : profileVerified ? (
            <>
              <CheckCircle className="mr-2 h-4 w-4" />
              Verified
            </>
          ) : (
            <>
              <Shield className="mr-2 h-4 w-4" />
              Verify Profile Code
            </>
          )}
        </Button>

        {verificationData && (
          <Alert className="border-green-200 bg-green-50">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <AlertDescription>
              <p className="font-medium text-green-800 text-sm mb-1">Profile Verified!</p>
              <p className="text-xs sm:text-sm text-green-700">{verificationData.message}</p>
              {verificationData.customerName && (
                <div className="text-sm sm:text-sm text-gray-700 mt-2">
                  <p className="font-medium">Name: <span className="font-bold text-base">{verificationData.customerName}</span></p>
                  {verificationData.phone && <p>Phone: <span className="font-bold text-base">{verificationData.phone}</span></p>}
                </div>
              )}
            </AlertDescription>
          </Alert>
        )}

        {usageWarning && (
          <Alert className="border-yellow-200 bg-yellow-50">
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
            <AlertDescription>
              <p className="font-medium text-yellow-800 text-sm mb-1">Usage Warning</p>
              <p className="text-xs sm:text-sm text-yellow-700">{usageWarning.message}</p>
              {usageWarning.details && (
                <div className="text-xs text-gray-600 mt-2">
                  <p>Previously used: {usageWarning.details.variationName}</p>
                  <p>Date: {new Date(usageWarning.details.createdAt).toLocaleDateString()}</p>
                </div>
              )}
              <p className="text-xs text-yellow-700 mt-2 font-medium">
                JAMB may reject duplicate purchases
              </p>
            </AlertDescription>
          </Alert>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              handleClearVerification();
              onStepChange('customer');
            }}
            size="lg"
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Change Profile Code
          </Button>
          <Button
            type="button"
            onClick={handleNext}
            disabled={!profileVerified}
            className={usageWarning ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
            size="lg"
          >
            {usageWarning ? 'Proceed Anyway' : 'Continue'}
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>

        <div className="flex gap-3 pt-4 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="flex-1"
            size="lg"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
        </div>
      </div>
    );
  }

  // ============= RENDER CUSTOMER STEP =============
  if (currentStep === 'customer') {
    return (
      <div className="space-y-4 sm:space-y-6">
        {/* JAMB Profile First */}
        {isJAMB && (
          <div className="space-y-3 sm:space-y-4">
            <Alert className="border-blue-200 bg-blue-50">
              <Shield className="h-4 w-4 text-blue-600" />
              <AlertDescription className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-blue-800 text-sm">JAMB Verification Required</p>
                  <p className="text-xs text-blue-600">Verify your profile first</p>
                </div>
                {profileVerified && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleClearVerification}
                    className="text-xs text-blue-600 px-2"
                  >
                    <RefreshCw className="h-3 w-3 mr-1" />
                    Change
                  </Button>
                )}
              </AlertDescription>
            </Alert>

            <Card className="border-2">
              <CardContent className="p-3 sm:p-4 space-y-3">
                <Label htmlFor="profileId" className="text-sm sm:text-base font-medium flex items-center gap-1">
                  <Lock className="h-4 w-4" />
                  JAMB Profile Code <span className="text-red-500">*</span>
                </Label>

                <div className="relative">
                  <Input
                    id="profileId"
                    placeholder="Enter JAMB Profile Code"
                    value={formData.profileId || ''}
                    onChange={(e) => {
                      const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                      setFormData(prev => ({ ...prev, profileId: value }));
                      setErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.profileId;
                        return newErrors;
                      });
                    }}
                    className={cn(
                      'font-mono text-base sm:text-lg pr-10',
                      errors.profileId && 'border-red-500 focus-visible:ring-red-500',
                      profileVerified && 'border-green-500 bg-green-50'
                    )}
                    maxLength={15}
                    disabled={profileVerified}
                  />
                  {profileVerified && (
                    <CheckCircle className="absolute right-3 top-1/2 -translate-y-1/2 h-5 w-5 text-green-500" />
                  )}
                </div>

                {errors.profileId ? (
                  <p className="text-xs sm:text-sm text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3 flex-shrink-0" />
                    {errors.profileId}
                  </p>
                ) : (
                  <p className="text-xs text-gray-600">10 digits code from JAMB via SMS</p>
                )}

                {formData.profileId && !profileVerified && (
                  <Button
                    type="button"
                    onClick={handleVerifyProfile}
                    disabled={verifying || formData.profileId.length < 10}
                    className="w-full"
                    size="lg"
                  >
                    {verifying ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      <>
                        <Shield className="mr-2 h-4 w-4" />
                        Verify Profile Code
                      </>
                    )}
                  </Button>
                )}

                {profileVerified && verificationData && (
                  <Alert className="border-green-200 bg-green-50">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                    <AlertDescription>
                      <p className="font-medium text-green-800 text-sm">Verified</p>
                      {verificationData.customerName && (
                        <div className="text-sm text-green-700 mt-1">
                          Name: <span className="font-bold text-base">{verificationData.customerName}</span>
                        </div>
                      )}
                      {verificationData.phone && (
                        <p className="text-xs text-green-700">Phone: {verificationData.phone}</p>
                      )}
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            <Separator className="my-4 sm:my-6" />
          </div>
        )}

        {/* Other Fields - Show if NOT JAMB OR if verified */}
        {(!isJAMB || profileVerified) && (
          <div className="space-y-4 sm:space-y-6">
            <div className="flex items-center gap-2">
              <User className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
              <h3 className="text-base sm:text-lg font-semibold">Customer Information</h3>
            </div>

            {/* Use My Info - NOT for JAMB */}
            {!isGuest && user && !isJAMB && (
              <Card className="border-blue-200 bg-blue-50">
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 flex-1 min-w-0">
                      <Switch
                        id="use-my-info"
                        checked={useMyInfo}
                        onCheckedChange={handleUseMyInfo}
                      />
                      <Label htmlFor="use-my-info" className="cursor-pointer text-sm truncate">
                        Use my account info
                      </Label>
                    </div>
                    {useMyInfo && (
                      <Badge className="bg-blue-600 text-white text-[10px] px-2 py-0.5">
                        <Check className="h-3 w-3 mr-1" />
                        Auto-filled
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="customerName" className="text-sm flex items-center gap-1">
                <User className="h-3.5 w-3.5" />
                Full Name {profileVerified && <span className="text-red-500">*</span>}
              </Label>
              <div className="relative">
                <Input
                  id="customerName"
                  placeholder="Enter full name"
                  value={formData.customerName || ''}
                  onChange={(e) => {
                    if (!profileVerified || !isJAMB) {
                      setFormData(prev => ({ ...prev, customerName: e.target.value }));
                      setErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.customerName;
                        return newErrors;
                      });
                    }
                  }}
                  className={cn(
                    "text-sm sm:text-base",
                    errors.customerName && "border-red-500 focus-visible:ring-red-500",
                    profileVerified && isJAMB && "bg-gray-50"
                  )}
                  disabled={profileVerified && isJAMB}
                />
                {profileVerified && isJAMB && (
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                )}
              </div>
              {errors.customerName && (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.customerName}
                </p>
              )}
              {profileVerified && isJAMB && (
                <p className="text-xs text-gray-500">Name verified from JAMB</p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone" className="text-sm flex items-center gap-1">
                <Phone className="h-3.5 w-3.5" />
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Input
                  id="phone"
                  type="tel"
                  placeholder="08012345678"
                  value={formData.phone || ''}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    if (value.length <= 11) {
                      setFormData(prev => ({ ...prev, phone: value }));
                      setErrors(prev => {
                        const newErrors = { ...prev };
                        delete newErrors.phone;
                        return newErrors;
                      });
                    }
                  }}
                  className={cn(
                    'text-sm sm:text-base',
                    errors.phone && 'border-red-500 focus-visible:ring-red-500',
                    profileVerified && isJAMB && verificationData?.phone && "bg-gray-50"
                  )}
                  maxLength={11}
                  disabled={profileVerified && isJAMB && verificationData?.phone}
                />
                {profileVerified && isJAMB && verificationData?.phone && (
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                )}
              </div>
              {errors.phone ? (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3 flex-shrink-0" />
                  {errors.phone}
                </p>
              ) : profileVerified && isJAMB ? (
                <p className="text-xs text-gray-500">Phone verified from JAMB</p>
              ) : (
                <p className="text-xs text-gray-600">11-digit Nigerian number</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-sm flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" />
                Email Address (Optional)
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={formData.email || ''}
                onChange={(e) => {
                  setFormData(prev => ({ ...prev, email: e.target.value }));
                  setErrors(prev => {
                    const newErrors = { ...prev };
                    delete newErrors.email;
                    return newErrors;
                  });
                }}
                className={cn(
                  'text-sm sm:text-base',
                  errors.email && 'border-red-500 focus-visible:ring-red-500'
                )}
              />
              {errors.email ? (
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.email}
                </p>
              ) : (
                <p className="text-xs text-gray-600">For receipt and notifications</p>
              )}
            </div>

            {/* Quantity - Not for JAMB */}
            {!isJAMB && supportsMultipleQuantity && (
              <div className="space-y-2">
                <Label htmlFor="quantity" className="text-sm flex items-center gap-1">
                  <Package className="h-3.5 w-3.5" />
                  Quantity
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      quantity: Math.max(1, (prev.quantity || 1) - 1)
                    }))}
                    disabled={(formData.quantity || 1) <= 1}
                    className="h-10 w-10 flex-shrink-0"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    max="10"
                    value={formData.quantity || 1}
                    onChange={(e) => setFormData(prev => ({
                      ...prev,
                      quantity: Math.max(1, Math.min(10, parseInt(e.target.value) || 1))
                    }))}
                    className="text-center text-base font-semibold w-20 flex-shrink-0"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      quantity: Math.min(10, (prev.quantity || 1) + 1)
                    }))}
                    disabled={(formData.quantity || 1) >= 10}
                    className="h-10 w-10 flex-shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs sm:text-sm text-green-600 font-semibold truncate">
                      {formData.quantity || 1} PIN{formData.quantity !== 1 ? 's' : ''}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      = ₦{totalAmount.toLocaleString()}
                    </p>
                  </div>
                </div>
                {errors.quantity && (
                  <p className="text-xs text-red-500 flex items-center gap-1">
                    <AlertCircle className="h-3 w-3" />
                    {errors.quantity}
                  </p>
                )}
                <p className="text-xs text-gray-600">Maximum 10 units per transaction</p>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 pt-4 sm:pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="flex-1"
            size="lg"
            disabled={loading}
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Button
            type="button"
            onClick={handleNext}
            className="flex-1"
            size="lg"
            disabled={isJAMB ? !profileVerified || !formData.phone : !formData.phone}
          >
            {isJAMB ? 'Verify Profile' : 'Continue'}
            <ChevronRight className="h-4 w-4 ml-2" />
          </Button>
        </div>
      </div>
    );
  }

  // ============= RENDER PAYMENT STEP =============
  if (currentStep === 'payment') {
    const isWalletPayment = formData.payWithWallet && !isGuest;
    const hasSufficientBalance = walletBalance !== null && totalAmount <= walletBalance;

    return (
      <div className="space-y-4 sm:space-y-6">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
          <h3 className="text-base sm:text-lg font-semibold">Payment Method</h3>
        </div>

        {!isGuest && (
          <RadioGroup
            value={isWalletPayment ? 'wallet' : 'card'}
            onValueChange={(value) => {
              setFormData(prev => ({ ...prev, payWithWallet: value === 'wallet' }));
              setErrors({});
            }}
            className="space-y-3"
          >
            {/* Wallet Option */}
            <Card
              className={cn(
                "cursor-pointer transition-all border-2",
                isWalletPayment ? "border-primary bg-primary/5" : "border-gray-200 hover:border-primary/50"
              )}
              onClick={() => {
                setFormData(prev => ({ ...prev, payWithWallet: true }));
                setErrors({});
              }}
            >
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center gap-3">
                  <RadioGroupItem
                    value="wallet"
                    id="wallet"
                    className="flex-shrink-0"
                  />
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={cn(
                      "p-2 rounded-lg flex-shrink-0",
                      isWalletPayment ? "bg-primary/10" : "bg-gray-100"
                    )}>
                      <Wallet className={cn(
                        "h-5 w-5",
                        isWalletPayment ? "text-primary" : "text-gray-600"
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Label htmlFor="wallet" className="text-sm sm:text-base font-medium cursor-pointer">
                        Wallet Balance
                      </Label>
                      <p className="text-xs sm:text-sm text-gray-500 mt-0.5 truncate">
                        {walletBalance !== null ? `₦${walletBalance.toLocaleString()}` : 'Loading...'}
                      </p>
                    </div>
                    {isWalletPayment && (
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                    )}
                  </div>
                </div>
                {!hasSufficientBalance && walletBalance !== null && isWalletPayment && (
                  <Alert variant="destructive" className="mt-3">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription className="text-xs">
                      Insufficient balance. Need ₦{(totalAmount - walletBalance).toLocaleString()} more.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>

            {/* Card Option */}
            <Card
              className={cn(
                "cursor-pointer transition-all border-2",
                !isWalletPayment ? "border-primary bg-primary/5" : "border-gray-200 hover:border-primary/50"
              )}
              onClick={() => {
                setFormData(prev => ({ ...prev, payWithWallet: false }));
                setErrors({});
              }}
            >
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-center gap-3">
                  <RadioGroupItem
                    value="card"
                    id="card"
                    className="flex-shrink-0"
                  />
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className={cn(
                      "p-2 rounded-lg flex-shrink-0",
                      !isWalletPayment ? "bg-primary/10" : "bg-gray-100"
                    )}>
                      <CreditCard className={cn(
                        "h-5 w-5",
                        !isWalletPayment ? "text-primary" : "text-gray-600"
                      )} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <Label htmlFor="card" className="text-sm sm:text-base font-medium cursor-pointer">
                        Debit/Credit Card
                      </Label>
                      <p className="text-xs sm:text-sm text-gray-500 mt-0.5">
                        Secure via Paystack
                      </p>
                    </div>
                    {!isWalletPayment && (
                      <Check className="h-5 w-5 text-primary flex-shrink-0" />
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </RadioGroup>
        )}

        {isGuest && (
          <Alert className="border-blue-200 bg-blue-50">
            <Info className="h-4 w-4 text-blue-600" />
            <AlertDescription>
              <p className="font-medium text-blue-800 text-sm">Secure Card Payment</p>
              <p className="text-xs text-blue-700 mt-1">You'll be redirected to Paystack</p>
            </AlertDescription>
          </Alert>
        )}

        {/* Order Summary */}
        <Card className="bg-gray-50 border-2">
          <CardContent className="p-3 sm:p-4 space-y-2 sm:space-y-3">
            <h4 className="font-semibold text-sm sm:text-base">Order Summary</h4>
            <div className="space-y-2 text-xs sm:text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Service</span>
                <span className="font-medium text-right truncate ml-2">{service.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Option</span>
                <span className="font-medium text-right truncate ml-2">{variation.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Unit Price</span>
                <span>₦{variation.sellingPrice.toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Quantity</span>
                <span>{quantity}</span>
              </div>
              <Separator />
              <div className="flex justify-between text-base sm:text-lg font-bold">
                <span>Total</span>
                <span className="text-primary">₦{totalAmount.toLocaleString()}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Terms */}
        <Card className="border-2">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                id="terms"
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked);
                  setErrors({});
                }}
                className="mt-1 flex-shrink-0 h-4 w-4"
              />
              <Label htmlFor="terms" className="text-xs sm:text-sm cursor-pointer flex-1 leading-relaxed">
                I confirm all information is correct and agree to the Terms and Conditions.
                All purchases are non-refundable.
              </Label>
            </div>
            {errors.terms && (
              <p className="text-xs text-red-600 mt-2 flex items-center gap-1">
                <AlertCircle className="h-3 w-3" />
                {errors.terms}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Navigation */}
        <div className="flex gap-3 pt-4 sm:pt-6 border-t">
          <Button
            type="button"
            variant="outline"
            onClick={handleBack}
            className="flex-1"
            disabled={loading}
            size="lg"
          >
            <ChevronLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={loading || !acceptTerms || (isWalletPayment && !hasSufficientBalance)}
            onClick={handleSubmit}
            size="lg"
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              <>
                <Shield className="mr-2 h-4 w-4" />
                Pay ₦{totalAmount.toLocaleString()}
              </>
            )}
          </Button>
        </div>

        {/* Security Badge */}
        <div className="flex items-center justify-center gap-2 text-[10px] sm:text-xs text-gray-500 pt-2">
          <Shield className="h-3 w-3" />
          <span>Secured by 256-bit SSL encryption</span>
        </div>
      </div>
    );
  }

  return null;
}
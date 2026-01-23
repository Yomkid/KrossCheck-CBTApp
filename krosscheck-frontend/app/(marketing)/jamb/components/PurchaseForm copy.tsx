// src/app/(dashboard)/services/components/PurchaseForm.tsx - ABSOLUTE FINAL VERSION
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Switch } from '@/components/system/switch';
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
  Package
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/system/separator';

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
      // For JAMB: Only save if verified OR we have partial data
      if (isJAMB && !profileVerified && formData.profileId) {
        const storageKey = getStorageKey.formData(service.id, variation.variationCode);
        localStorage.setItem(storageKey, JSON.stringify({
          profileId: formData.profileId
        }));
        return;
      }
      
      const storageKey = getStorageKey.formData(service.id, variation.variationCode);
      const saveData = {
        phone: formData.phone,
        email: formData.email,
        profileId: formData.profileId,
        customerName: formData.customerName,
        quantity: formData.quantity,
      };
      
      console.log('💾 Auto-saving:', saveData);
      localStorage.setItem(storageKey, JSON.stringify(saveData));
    }
  }, [formData, service.id, variation.variationCode, currentStep, isJAMB, profileVerified]);

  // Auto-fill user info for non-JAMB services
  useEffect(() => {
    if (!isGuest && user && !isJAMB) {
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
        newErrors.profileId = 'Please verify your JAMB Profile Code first';
        toast.error('Please verify your JAMB Profile Code before continuing');
        return false;
      }

      // Phone
      const phoneValidation = servicesService.validatePhoneNumber(formData.phone || '');
      if (!phoneValidation.isValid) {
        newErrors.phone = phoneValidation.message || 'Phone number is required';
      }

      // Email (optional)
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

    if (step === 'verification' && isJAMB && !profileVerified) {
      newErrors.verification = 'Please verify Profile Code first';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // ============= PROFILE VERIFICATION =============
  const handleVerifyProfile = async () => {
    if (!formData.profileId) {
      toast.error('Please enter your JAMB Profile Code');
      setErrors(prev => ({ ...prev, profileId: 'Profile Code is required' }));
      return;
    }

    const validation = servicesService.validateProfileId(formData.profileId);
    if (!validation.isValid) {
      toast.error(validation.message || 'Invalid Profile Code');
      setErrors(prev => ({ ...prev, profileId: validation.message || 'Invalid format' }));
      return;
    }

    setVerifying(true);
    setErrors(prev => ({ ...prev, profileId: '' }));
    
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
        setErrors(prev => ({ ...prev, profileId: errorMsg }));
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
      setErrors(prev => ({ ...prev, profileId: errorMessage }));
      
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
      const firstError = Object.values(errors)[0];
      if (firstError) toast.error(firstError);
      return;
    }

    setLoading(true);
    
    try {
      const finalData = {
        ...formData,
        phone: (formData.phone || '').replace(/\D/g, ''),
        quantity: quantity,
      };
      
      const phoneValidation = servicesService.validatePhoneNumber(finalData.phone);
      if (!phoneValidation.isValid) {
        setErrors({ phone: phoneValidation.message || 'Invalid phone' });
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
      <div className="space-y-6">
        <div className="text-center">
          <Shield className="h-12 w-12 mx-auto text-blue-500 mb-4" />
          <h3 className="text-lg font-medium">Verify Profile Code</h3>
          <p className="text-gray-600 mt-2">
            JAMB requires profile verification for PIN purchase
          </p>
        </div>

        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg">
            <p className="text-sm text-gray-500 mb-1">Profile Code to verify</p>
            <p className="font-mono font-bold text-lg">{formData.profileId}</p>
          </div>

          <Button
            type="button"
            onClick={handleVerifyProfile}
            disabled={verifying || profileVerified}
            className="w-full"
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
              'Verify Profile Code'
            )}
          </Button>

          {verificationData && (
            <div className="p-4 rounded-lg border border-green-200 bg-green-50">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-green-800 mb-1">✅ Profile Verified</p>
                  <p className="text-sm mb-2">{verificationData.message}</p>
                  {verificationData.customerName && (
                    <div className="text-sm text-gray-700 mt-2">
                      <p className="font-medium">Verified Name:</p>
                      <p>{verificationData.customerName}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {usageWarning && (
            <div className="p-4 rounded-lg border border-yellow-200 bg-yellow-50">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-medium text-yellow-800 mb-1">⚠️ Usage Warning</p>
                  <p className="text-sm mb-2">{usageWarning.message}</p>
                  {usageWarning.details && (
                    <div className="text-xs text-gray-600 mt-2">
                      <p>Previously used for: {usageWarning.details.variationName}</p>
                      <p>Date: {new Date(usageWarning.details.createdAt).toLocaleDateString()}</p>
                    </div>
                  )}
                  <p className="text-xs text-yellow-700 mt-2 font-medium">
                    JAMB may reject duplicate purchases
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                handleClearVerification();
                onStepChange('customer');
              }}
            >
              Change ID
            </Button>
            <Button
              type="button"
              onClick={handleNext}
              disabled={!profileVerified}
              className={usageWarning ? 'bg-yellow-600 hover:bg-yellow-700' : ''}
            >
              {usageWarning ? 'Proceed Anyway' : 'Continue'}
            </Button>
          </div>
        </div>

        <div className="flex gap-3 pt-6 border-t">
          <Button type="button" variant="outline" onClick={handleBack} className="flex-1">
            Back
          </Button>
        </div>
      </div>
    );
  }

  // ============= RENDER CUSTOMER STEP =============
  if (currentStep === 'customer') {
    return (
      <div className="space-y-6">
        {/* JAMB Profile First */}
        {isJAMB && (
          <div className="space-y-4">
            <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-blue-600" />
                <div>
                  <p className="font-medium text-blue-800">JAMB Verification Required</p>
                  <p className="text-xs text-blue-600">Verify profile first</p>
                </div>
              </div>
              {profileVerified && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleClearVerification}
                  className="text-xs text-blue-600"
                >
                  <RefreshCw className="h-3 w-3 mr-1" />
                  Change
                </Button>
              )}
            </div>

            <div className="space-y-3 p-4 bg-gray-50 rounded-lg border">
              <Label htmlFor="profileId" className="text-base font-medium">
                JAMB Profile Code <span className="text-red-500">*</span>
              </Label>

              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="profileId"
                  placeholder="Enter JAMB Profile Code"
                  value={formData.profileId || ''}
                  onChange={(e) => {
                    const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                    setFormData(prev => ({ ...prev, profileId: value }));
                    setErrors(prev => ({ ...prev, profileId: '' }));
                  }}
                  className={cn(
                    'pl-10 font-mono text-lg',
                    errors.profileId && 'border-red-500',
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
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
                  {errors.profileId}
                </p>
              ) : (
                <p className="text-xs text-gray-600">10-15 character code from JAMB</p>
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
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <CheckCircle className="h-5 w-5 text-green-600 mb-2" />
                  <p className="font-medium text-green-800">✓ Verified</p>
                  {verificationData.customerName && (
                    <p className="text-sm text-green-700">Name: {verificationData.customerName}</p>
                  )}
                  {verificationData.phone && (
                    <p className="text-sm text-green-700">Phone: {verificationData.phone}</p>
                  )}
                </div>
              )}

              {usageWarning && (
                <div className="p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-yellow-600 mb-1" />
                  <p className="text-sm text-yellow-800">{usageWarning.message}</p>
                </div>
              )}
            </div>

            <Separator className="my-6" />
          </div>
        )}

        {/* Other Fields - Show if NOT JAMB OR if verified */}
        {(!isJAMB || profileVerified) && (
          <div className="space-y-6">
            <h3 className="text-lg font-semibold">Customer Information</h3>

            {/* Use My Info - NOT for JAMB */}
            {!isGuest && user && !isJAMB && (
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg border border-blue-200">
                <div className="flex items-center gap-2">
                  <Switch id="use-my-info" checked={useMyInfo} onCheckedChange={handleUseMyInfo} />
                  <Label htmlFor="use-my-info" className="cursor-pointer">
                    Use my account information
                  </Label>
                </div>
                {useMyInfo && <span className="text-xs text-blue-600 font-medium">✓ Auto-filled</span>}
              </div>
            )}

            {/* Name */}
            <div className="space-y-2">
              <Label htmlFor="customerName">
                Full Name {profileVerified && <span className="text-red-500">*</span>}
              </Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="customerName"
                  placeholder="Enter full name"
                  value={formData.customerName || ''}
                  onChange={(e) => {
                    if (!profileVerified || !isJAMB) {
                      setFormData(prev => ({ ...prev, customerName: e.target.value }));
                    }
                  }}
                  className="pl-10"
                  disabled={profileVerified && isJAMB}
                />
                {profileVerified && isJAMB && (
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                )}
              </div>
              {profileVerified && isJAMB && (
                <p className="text-xs text-gray-500">Name verified from JAMB</p>
              )}
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="phone"
                  type="tel"
                  placeholder="08012345678"
                  value={formData.phone || ''}
                  onChange={(e) => {
                    const value = e.target.value.replace(/\D/g, '');
                    if (value.length <= 11) {
                      setFormData(prev => ({ ...prev, phone: value }));
                      setErrors(prev => ({ ...prev, phone: '' }));
                    }
                  }}
                  className={cn('pl-10', errors.phone && 'border-red-500')}
                  maxLength={11}
                  disabled={profileVerified && isJAMB && verificationData?.phone}
                />
                {profileVerified && isJAMB && verificationData?.phone && (
                  <Lock className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                )}
              </div>
              {errors.phone ? (
                <p className="text-sm text-red-600 flex items-center gap-1">
                  <AlertCircle className="h-3 w-3" />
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
              <Label htmlFor="email">Email Address (Optional)</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  value={formData.email || ''}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, email: e.target.value }));
                    setErrors(prev => ({ ...prev, email: '' }));
                  }}
                  className={cn('pl-10', errors.email && 'border-red-500')}
                />
              </div>
              {errors.email ? (
                <p className="text-sm text-red-600">{errors.email}</p>
              ) : (
                <p className="text-xs text-gray-600">For receipt and notifications</p>
              )}
            </div>

            {/* Quantity - Not for JAMB */}
            {!isJAMB && supportsMultipleQuantity && (
              <div className="space-y-2">
                <Label htmlFor="quantity" className="flex items-center gap-2">
                  <Package className="h-4 w-4" />
                  Quantity
                </Label>
                <div className="flex items-center gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      quantity: Math.max(1, (prev.quantity || 1) - 1)
                    }))}
                    disabled={(formData.quantity || 1) <= 1}
                  >
                    -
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
                    className="text-center w-20"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      quantity: Math.min(10, (prev.quantity || 1) + 1)
                    }))}
                    disabled={(formData.quantity || 1) >= 10}
                  >
                    +
                  </Button>
                  <span className="text-sm text-green-600 font-medium">
                    {formData.quantity || 1} PIN{formData.quantity !== 1 ? 's' : ''} = ₦{totalAmount.toLocaleString()}
                  </span>
                </div>
                {errors.quantity && <p className="text-sm text-red-500">{errors.quantity}</p>}
                <p className="text-xs text-gray-600">Maximum 10 units per transaction</p>
              </div>
            )}
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-3 pt-6 border-t">
          <Button type="button" variant="outline" onClick={handleBack} className="flex-1">
            Back
          </Button>
          <Button
            type="button"
            onClick={handleNext}
            className="flex-1"
            disabled={isJAMB ? !profileVerified || !formData.phone : !formData.phone}
          >
            {isJAMB ? 'Verify Profile' : 'Continue to Payment'}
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
      <div className="space-y-6">
        <h3 className="text-lg font-semibold">Payment Method</h3>

        {!isGuest && (
          <RadioGroup
            value={isWalletPayment ? 'wallet' : 'card'}
            onValueChange={(value) => {
              setFormData(prev => ({ ...prev, payWithWallet: value === 'wallet' }));
              setErrors(prev => ({ ...prev, payment: '' }));
            }}
            className="space-y-3"
          >
            <div className={cn(
              "p-4 border-2 rounded-lg cursor-pointer",
              isWalletPayment ? "border-blue-500 bg-blue-50" : "border-gray-200"
            )}>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="wallet" id="wallet" />
                <Label htmlFor="wallet" className="flex-1 cursor-pointer">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Wallet className="h-5 w-5 text-blue-600" />
                      <div>
                        <p className="font-medium">Wallet Balance</p>
                        <p className="text-sm text-gray-600">Pay from wallet</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">
                        {walletBalance !== null ? `₦${walletBalance.toLocaleString()}` : <Loader2 className="h-4 w-4 animate-spin" />}
                      </p>
                      {walletBalance !== null && !hasSufficientBalance && (
                        <p className="text-xs text-red-600">Insufficient</p>
                      )}
                    </div>
                  </div>
                </Label>
              </div>
            </div>

            <div className={cn(
              "p-4 border-2 rounded-lg cursor-pointer",
              !isWalletPayment ? "border-green-500 bg-green-50" : "border-gray-200"
            )}>
              <div className="flex items-center gap-2">
                <RadioGroupItem value="card" id="card" />
                <Label htmlFor="card" className="flex-1 cursor-pointer">
                  <div className="flex items-center gap-3">
                    <CreditCard className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="font-medium">Debit/Credit Card</p>
                      <p className="text-sm text-gray-600">Secure via Paystack</p>
                    </div>
                  </div>
                </Label>
              </div>
            </div>
          </RadioGroup>
        )}

        {isGuest && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <Info className="h-5 w-5 text-blue-600 mb-2" />
            <p className="font-medium text-blue-800">Secure Card Payment</p>
            <p className="text-sm text-blue-700">Redirecting to Paystack</p>
          </div>
        )}

        {errors.payment && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600 flex items-center gap-2">
              <AlertCircle className="h-4 w-4" />
              {errors.payment}
            </p>
          </div>
        )}

        <div className="p-4 bg-gray-50 rounded-lg border space-y-3">
          <h4 className="font-medium">Order Summary</h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Service</span>
              <span className="font-medium">{service.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Option</span>
              <span className="font-medium">{variation.name}</span>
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
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span className="text-lg">₦{totalAmount.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="p-4 bg-gray-50 rounded-lg border">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="terms"
              checked={acceptTerms}
              onChange={(e) => {
                setAcceptTerms(e.target.checked);
                setErrors(prev => ({ ...prev, terms: '' }));
              }}
              className="mt-1"
            />
            <Label htmlFor="terms" className="text-sm cursor-pointer flex-1">
              I confirm all information is correct and agree to Terms. Purchases are non-refundable.
            </Label>
          </div>
          {errors.terms && <p className="text-sm text-red-600 mt-2">{errors.terms}</p>}
        </div>

        <div className="flex gap-3 pt-6 border-t">
          <Button type="button" variant="outline" onClick={handleBack} className="flex-1" disabled={loading}>
            Back
          </Button>
          <Button
            type="submit"
            className="flex-1"
            disabled={loading || !acceptTerms || (isWalletPayment && !hasSufficientBalance)}
            onClick={handleSubmit}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Processing...
              </>
            ) : (
              `Pay ₦${totalAmount.toLocaleString()}`
            )}
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
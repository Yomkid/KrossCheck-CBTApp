// app/jamb/components/JambPurchaseForm.tsx - REDESIGNED MOBILE-FIRST
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Card, CardContent } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { servicesService } from '@/lib/services/services.service';
import { walletService } from '@/lib/services/wallet.service';
import { useAuth } from '@/contexts/AuthContext';
import {
  Loader2,
  CreditCard,
  Wallet,
  Info,
  AlertCircle,
  CheckCircle,
  Shield,
  Check,
  ChevronRight,
  XCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

interface JambPurchaseFormProps {
  service: any;
  variation: any;
}

export function JambPurchaseForm({
  service,
  variation,
}: JambPurchaseFormProps) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  
  // JAMB verification state
  const [profileVerified, setProfileVerified] = useState(false);
  const [verificationData, setVerificationData] = useState<any>(null);
  
  // Wallet state
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    profileId: '',
    customerName: '',
    phone: '',
    email: '',
    payWithWallet: false,
  });

  // Guest-specific fields
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  
  const [acceptTerms, setAcceptTerms] = useState(false);

  const totalAmount = variation.sellingPrice;
  const isAuthenticated = !!user;

  // Auto-fill for logged-in users
  useEffect(() => {
    if (isAuthenticated && user && !formData.phone) {
      setFormData(prev => ({
        ...prev,
        email: user.email || prev.email,
        phone: user.phone || prev.phone,
        customerName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || prev.customerName,
      }));
    }
  }, [isAuthenticated, user]);

  // Fetch wallet balance for logged-in users
  useEffect(() => {
    if (isAuthenticated) {
      fetchWalletBalance();
    }
  }, [isAuthenticated]);

  const fetchWalletBalance = async () => {
    if (!isAuthenticated) return;
    
    try {
      setLoadingWallet(true);
      const wallet = await walletService.getMyWallet();
      setWalletBalance(wallet.balance);
    } catch (error) {
      console.error('Failed to fetch wallet balance:', error);
      setWalletBalance(null);
    } finally {
      setLoadingWallet(false);
    }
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

      setProfileVerified(true);
      setVerificationData(verifyResult);

      // Auto-fill from verification
      const updates: any = {};
      if (verifyResult.customerName) updates.customerName = verifyResult.customerName;
      if (verifyResult.phone) updates.phone = verifyResult.phone;

      if (Object.keys(updates).length > 0) {
        setFormData(prev => ({ ...prev, ...updates }));
      }

      toast.success('Profile verified successfully!');

    } catch (error: any) {
      console.error('Verification failed:', error);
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

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Profile ID validation
    if (!formData.profileId) {
      newErrors.profileId = 'JAMB Profile Code is required';
    } else if (!profileVerified) {
      newErrors.profileId = 'Please verify your JAMB Profile Code';
    }

    // Phone validation
    const phoneToValidate = isAuthenticated ? formData.phone : guestPhone;
    const phoneValidation = servicesService.validatePhoneNumber(phoneToValidate || '');
    if (!phoneValidation.isValid) {
      newErrors.phone = phoneValidation.message || 'Phone number is required';
    }

    // Email validation
    const emailToValidate = isAuthenticated ? formData.email : guestEmail;
    if (emailToValidate && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailToValidate)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Guest-specific validation
    if (!isAuthenticated) {
      if (!guestEmail) {
        newErrors.guestEmail = 'Email is required for guest purchase';
      }
      
      if (!guestPhone) {
        newErrors.guestPhone = 'Phone number is required for guest purchase';
      }
    }

    // Wallet validation
    if (isAuthenticated && formData.payWithWallet && walletBalance !== null && totalAmount > walletBalance) {
      newErrors.payment = `Insufficient wallet balance. Need ₦${(totalAmount - walletBalance).toLocaleString()} more.`;
    }

    if (!acceptTerms) {
      newErrors.terms = 'You must accept the terms and conditions';
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length > 0) {
      const firstError = Object.values(newErrors)[0];
      toast.error(firstError);
      return false;
    }

    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setLoading(true);

    try {
      let response;

      if (isAuthenticated) {
        response = await servicesService.purchaseService({
          service: service.code,
          variationCode: variation.variationCode,
          profileId: formData.profileId,
          customerName: formData.customerName,
          phone: formData.phone,
          email: formData.email,
          payWithWallet: formData.payWithWallet,
          quantity: 1,
          callbackUrl: `${window.location.origin}/jamb/payment-callback`, // 👈 ADD THIS
        });
      } else {
        response = await servicesService.guestPurchase({
          service: service.code,
          variationCode: variation.variationCode,
          profileId: formData.profileId,
          customerName: formData.customerName,
          phone: guestPhone,
          email: guestEmail,
          quantity: 1,
          callbackUrl: `${window.location.origin}/jamb/payment-callback`, // 👈 ADD THIS
        });
      }

      if ('requiresPayment' in response && response.requiresPayment) {
        const paymentResponse = response as any;
        toast.loading('Redirecting to payment gateway...');
        
        if (paymentResponse.reference) {
          localStorage.setItem('pending_payment_reference', paymentResponse.reference);
        }
        
        setTimeout(() => {
          window.location.href = paymentResponse.paymentUrl;
        }, 1500);
      } else {
        toast.success('Purchase successful!');
        
        if (response.reference) {
          router.push(`/jamb/receipt/${response.reference}`);
        } else {
          router.push('/jamb/checkout');
        }
      }

    } catch (error: any) {
      console.error('Purchase failed:', error);
      
      let errorMessage = 'Purchase failed. Please try again.';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const canUseWallet = isAuthenticated && walletBalance !== null && totalAmount <= walletBalance;
  const walletShortfall = isAuthenticated && walletBalance !== null ? totalAmount - walletBalance : 0;

  if (authLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Auth Status */}
      <Alert className={cn(
        "border-2",
        isAuthenticated 
          ? "bg-gradient-to-r from-green-50 to-emerald-50 border-green-200" 
          : "bg-gradient-to-r from-amber-50 to-yellow-50 border-amber-200"
      )}>
        <div className="flex items-center gap-2">
          {isAuthenticated ? (
            <CheckCircle className="h-5 w-5 text-green-600" />
          ) : (
            <Info className="h-5 w-5 text-amber-600" />
          )}
          <AlertDescription className="flex-1">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="font-semibold text-sm">
                {isAuthenticated ? `Logged in as ${user?.email}` : 'Guest Purchase'}
              </span>
              {!isAuthenticated && (
                <a 
                  href="/login" 
                  className="text-xs text-blue-600 hover:underline font-medium"
                >
                  Login for wallet payment
                </a>
              )}
            </div>
          </AlertDescription>
        </div>
      </Alert>

      {/* STEP 1: VERIFICATION (Show this first) */}
      {!profileVerified ? (
        <div className="space-y-4">
          <div className="text-center py-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-gradient-to-br from-blue-100 to-indigo-100 mb-3">
              <Shield className="h-8 w-8 text-blue-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">
              Verify Your JAMB Profile
            </h3>
            <p className="text-sm text-gray-600">
              Enter your JAMB profile code to continue
            </p>
          </div>

          <Alert className="border-blue-200 bg-blue-50">
            <Shield className="h-4 w-4 text-blue-600" />
            <AlertDescription className="text-sm">
              Profile verification is required to ensure PIN delivery to the correct account
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            <Label htmlFor="profileId" className="text-sm font-semibold">
              JAMB Profile Code <span className="text-red-500">*</span>
            </Label>
            
            <Input
              id="profileId"
              placeholder="Enter your 10-digit code"
              value={formData.profileId}
              onChange={(e) => {
                const value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
                setFormData(prev => ({ ...prev, profileId: value }));
                setErrors(prev => ({ ...prev, profileId: '' }));
              }}
              className={cn(
                'font-mono text-lg tracking-wider h-14',
                errors.profileId && 'border-red-500 focus-visible:ring-red-500'
              )}
              maxLength={15}
            />
            
            {errors.profileId && (
              <Alert variant="destructive" className="py-2">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription className="text-sm">
                  {errors.profileId}
                </AlertDescription>
              </Alert>
            )}

            <p className="text-xs text-gray-500 flex items-center gap-1.5">
              <Info className="h-3.5 w-3.5" />
              You received this code via SMS from JAMB
            </p>

            <Button
              type="button"
              onClick={handleVerifyProfile}
              disabled={verifying || !formData.profileId || formData.profileId.length < 10}
              className="w-full h-12 text-base font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
            >
              {verifying ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Verifying...
                </>
              ) : (
                <>
                  Verify Profile Code
                  <ChevronRight className="ml-2 h-5 w-5" />
                </>
              )}
            </Button>
          </div>
        </div>
      ) : (
        /* STEP 2: FORM (Show after verification) */
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Verification Success */}
          <Alert className="border-2 border-green-300 bg-gradient-to-r from-green-50 to-emerald-50">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-bold text-green-900 text-base">Profile Verified Successfully!</p>
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-green-700">Profile Code:</span>
                    <span className="font-mono font-bold text-green-900">{formData.profileId}</span>
                  </div>
                  {verificationData?.customerName && (
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-green-700">Name:</span>
                      <span className="font-bold text-green-900 text-base">{verificationData.customerName}</span>
                    </div>
                  )}
                </div>
              </div>
            </AlertDescription>
          </Alert>

          {/* Customer Information */}
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
              <div className="w-1 h-5 bg-blue-600 rounded-full" />
              Contact Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Full Name */}
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="customerName" className="text-sm font-semibold">
                  Full Name
                </Label>
                <Input
                  id="customerName"
                  placeholder="Enter your full name"
                  value={formData.customerName}
                  onChange={(e) => {
                    setFormData(prev => ({ ...prev, customerName: e.target.value }));
                    setErrors(prev => ({ ...prev, customerName: '' }));
                  }}
                  disabled={profileVerified && verificationData?.customerName}
                  className="h-12"
                />
                {profileVerified && verificationData?.customerName && (
                  <p className="text-xs text-green-600 flex items-center gap-1">
                    <CheckCircle className="h-3.5 w-3.5" />
                    Auto-filled from JAMB verification
                  </p>
                )}
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-semibold">
                  Phone Number <span className="text-red-500">*</span>
                </Label>
                {isAuthenticated ? (
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="08012345678"
                    value={formData.phone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      if (value.length <= 11) {
                        setFormData(prev => ({ ...prev, phone: value }));
                        setErrors(prev => ({ ...prev, phone: '' }));
                      }
                    }}
                    maxLength={11}
                    disabled={profileVerified && verificationData?.phone}
                    className={cn('h-12', errors.phone && 'border-red-500')}
                  />
                ) : (
                  <Input
                    id="guestPhone"
                    type="tel"
                    placeholder="08012345678"
                    value={guestPhone}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\D/g, '');
                      if (value.length <= 11) {
                        setGuestPhone(value);
                        setErrors(prev => ({ ...prev, guestPhone: '' }));
                      }
                    }}
                    maxLength={11}
                    className={cn('h-12', errors.guestPhone && 'border-red-500')}
                  />
                )}
                {(errors.phone || errors.guestPhone) && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.phone || errors.guestPhone}
                  </p>
                )}
              </div>

              {/* Email Address */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-semibold">
                  Email Address {!isAuthenticated && <span className="text-red-500">*</span>}
                </Label>
                {isAuthenticated ? (
                  <Input
                    id="email"
                    type="email"
                    placeholder="your@email.com"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData(prev => ({ ...prev, email: e.target.value }));
                      setErrors(prev => ({ ...prev, email: '' }));
                    }}
                    className={cn('h-12', errors.email && 'border-red-500')}
                  />
                ) : (
                  <Input
                    id="guestEmail"
                    type="email"
                    placeholder="your@email.com"
                    value={guestEmail}
                    onChange={(e) => {
                      setGuestEmail(e.target.value);
                      setErrors(prev => ({ ...prev, guestEmail: '' }));
                    }}
                    className={cn('h-12', errors.guestEmail && 'border-red-500')}
                  />
                )}
                {(errors.email || errors.guestEmail) && (
                  <p className="text-xs text-red-600 flex items-center gap-1">
                    <AlertCircle className="h-3.5 w-3.5" />
                    {errors.email || errors.guestEmail}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Payment Method (Only for logged-in users) */}
          {isAuthenticated && (
            <div className="space-y-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <div className="w-1 h-5 bg-blue-600 rounded-full" />
                Payment Method
              </h3>
              
              {loadingWallet ? (
                <div className="flex items-center justify-center gap-2 py-8 text-gray-500">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span className="text-sm">Loading wallet balance...</span>
                </div>
              ) : (
                <RadioGroup
                  value={formData.payWithWallet ? 'wallet' : 'card'}
                  onValueChange={(value) => {
                    setFormData(prev => ({ ...prev, payWithWallet: value === 'wallet' }));
                    setErrors(prev => ({ ...prev, payment: '' }));
                  }}
                  className="space-y-3"
                >
                  {/* Wallet Option */}
                  <label htmlFor="wallet">
                    <Card
                      className={cn(
                        "cursor-pointer transition-all border-2",
                        formData.payWithWallet 
                          ? "border-blue-600 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-md" 
                          : "border-gray-200 hover:border-blue-300"
                      )}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          <RadioGroupItem value="wallet" id="wallet" className="mt-1" />
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center gap-3">
                              <div className={cn(
                                "p-2 rounded-lg",
                                formData.payWithWallet ? "bg-blue-600" : "bg-blue-100"
                              )}>
                                <Wallet className={cn(
                                  "h-5 w-5",
                                  formData.payWithWallet ? "text-white" : "text-blue-600"
                                )} />
                              </div>
                              <div className="flex-1">
                                <p className="font-semibold text-gray-900">Wallet Balance</p>
                                <p className={cn(
                                  "text-lg font-bold",
                                  canUseWallet ? "text-green-600" : "text-red-600"
                                )}>
                                  ₦{walletBalance?.toLocaleString() || '0'}
                                  {walletBalance !== null && walletBalance < totalAmount && (
                                    <span className="text-xs font-normal text-gray-600 ml-2">available</span>
                                  )}
                                </p>
                              </div>
                            </div>

                            {/* Low Balance Warning */}
                            {walletBalance !== null && walletBalance < totalAmount && (
                              <Alert variant="destructive" className="py-2">
                                <XCircle className="h-4 w-4" />
                                <AlertDescription className="text-xs">
                                  <span className="font-bold">Insufficient balance.</span> You need{' '}
                                  <span className="font-bold">₦{walletShortfall.toLocaleString()}</span> more.
                                </AlertDescription>
                              </Alert>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </label>

                  {/* Card Option */}
                  <label htmlFor="card">
                    <Card
                      className={cn(
                        "cursor-pointer transition-all border-2",
                        !formData.payWithWallet 
                          ? "border-green-600 bg-gradient-to-br from-green-50 to-emerald-50 shadow-md" 
                          : "border-gray-200 hover:border-green-300"
                      )}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <RadioGroupItem value="card" id="card" />
                          <div className="flex items-center gap-3 flex-1">
                            <div className={cn(
                              "p-2 rounded-lg",
                              !formData.payWithWallet ? "bg-green-600" : "bg-green-100"
                            )}>
                              <CreditCard className={cn(
                                "h-5 w-5",
                                !formData.payWithWallet ? "text-white" : "text-green-600"
                              )} />
                            </div>
                            <div>
                              <p className="font-semibold text-gray-900">Debit/Credit Card</p>
                              <p className="text-sm text-gray-600">Secure payment via Paystack</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </label>
                </RadioGroup>
              )}
            </div>
          )}

          {/* Guest Payment Notice */}
          {!isAuthenticated && (
            <Alert className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
              <CreditCard className="h-5 w-5 text-blue-600" />
              <AlertDescription>
                <p className="font-bold text-blue-900 mb-1">Card Payment</p>
                <p className="text-sm text-blue-700">You'll be securely redirected to Paystack to complete payment.</p>
              </AlertDescription>
            </Alert>
          )}

          {/* Terms */}
          <div className="space-y-3">
            <div className="flex items-start gap-3 p-4 bg-gray-50 rounded-lg border-2 border-gray-200">
              <input
                type="checkbox"
                id="terms"
                checked={acceptTerms}
                onChange={(e) => {
                  setAcceptTerms(e.target.checked);
                  setErrors(prev => ({ ...prev, terms: '' }));
                }}
                className="mt-1 w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
              />
              <Label htmlFor="terms" className="text-sm cursor-pointer leading-relaxed text-gray-700">
                I confirm all information is correct and agree to the{' '}
                <a href="/terms" className="text-blue-600 hover:underline font-medium">Terms and Conditions</a>.
                All purchases are non-refundable.
              </Label>
            </div>
            {errors.terms && (
              <p className="text-sm text-red-600 flex items-center gap-1">
                <AlertCircle className="h-4 w-4" />
                {errors.terms}
              </p>
            )}
          </div>

          {/* Submit Button */}
          <Button
            type="submit"
            className="w-full h-14 text-base font-bold bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg"
            disabled={loading || !acceptTerms || (isAuthenticated && formData.payWithWallet && !canUseWallet)}
          >
            {loading ? (
              <>
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Processing Payment...
              </>
            ) : (
              <>
                {isAuthenticated && formData.payWithWallet 
                  ? `Pay ₦${totalAmount.toLocaleString()} from Wallet`
                  : `Pay ₦${totalAmount.toLocaleString()} with Card`
                }
                <ChevronRight className="ml-2 h-5 w-5" />
              </>
            )}
          </Button>

          {/* Security Notice */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-full">
              <Shield className="h-4 w-4 text-gray-600" />
              <span className="text-xs text-gray-600 font-medium">256-bit SSL secured payment</span>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { servicesService } from '@/lib/services/services.service';
import { toast } from 'sonner';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

function PaymentCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleCallback = async () => {
      // Get reference from URL params or localStorage
      const reference = searchParams.get('reference') || 
                        searchParams.get('trxref') ||
                        localStorage.getItem('pending_payment_reference');

      if (!reference) {
        toast.error('Invalid payment reference');
        router.push('/dashboard/services');
        return;
      }

      // Show loading state
      toast.loading('Verifying payment...', { id: 'payment-verify' });

      try {
        // Poll for payment status (webhook might take a few seconds)
        const checkStatus = async (attempt = 1, maxAttempts = 10): Promise<void> => {
          try {
            const statusResponse = await servicesService.checkPaymentStatus(reference);
            const status = statusResponse.status.toUpperCase(); // Normalize to uppercase

            console.log(`Payment check attempt ${attempt}:`, status);

            // Success states
            if (status === 'VENDED' || status === 'COMPLETED' || status === 'SUCCESS' || status === 'PAID') {
              toast.dismiss('payment-verify');
              toast.success('Payment successful! 🎉');

              // Clear all saved data
              localStorage.removeItem('pending_payment_reference');
              
              const savedService = localStorage.getItem('pending_payment_service');
              if (savedService) {
                try {
                  const { serviceId, variationCode } = JSON.parse(savedService);
                  localStorage.removeItem(`purchase_form_${serviceId}_${variationCode}`);
                  localStorage.removeItem(`purchase_step_${serviceId}_${variationCode}`);
                  localStorage.removeItem(`selected_variation_${serviceId}`);
                } catch (e) {
                  console.error('Failed to parse saved service:', e);
                }
              }
              localStorage.removeItem('pending_payment_service');

              // Redirect to receipt after brief delay
              setTimeout(() => {
                router.push(`/dashboard/services/receipt/${reference}`);
              }, 1500);
              
            } 
            // Failed states
            else if (status === 'FAILED') {
              toast.dismiss('payment-verify');
              toast.error('Payment verification failed');
              
              // Clear saved data
              localStorage.removeItem('pending_payment_reference');
              localStorage.removeItem('pending_payment_service');
              
              setTimeout(() => {
                router.push('/dashboard/services');
              }, 2000);
              
            } 
            // Pending states - retry
            else if (status === 'PENDING' || status === 'PROCESSING') {
              if (attempt < maxAttempts) {
                // Still pending, retry after delay
                const delay = Math.min(2000 * attempt, 5000); // Exponential backoff, max 5s
                setTimeout(() => checkStatus(attempt + 1, maxAttempts), delay);
              } else {
                // Max attempts reached
                toast.dismiss('payment-verify');
                toast.warning('Payment verification is taking longer than expected. Please check "My Purchases" for status.');
                
                setTimeout(() => {
                  router.push('/dashboard/services/my-purchases');
                }, 2000);
              }
            } 
            // Unknown status
            else {
              console.warn('Unknown payment status:', statusResponse.status);
              
              if (attempt < maxAttempts) {
                setTimeout(() => checkStatus(attempt + 1, maxAttempts), 2000);
              } else {
                throw new Error(`Unknown payment status: ${statusResponse.status}`);
              }
            }
            
          } catch (error: any) {
            console.error(`Payment check error (attempt ${attempt}):`, error);
            
            // Retry on error if under max attempts
            if (attempt < maxAttempts) {
              const delay = 2000 * attempt;
              setTimeout(() => checkStatus(attempt + 1, maxAttempts), delay);
            } else {
              throw error;
            }
          }
        };

        await checkStatus();

      } catch (error: any) {
        console.error('Payment verification failed:', error);
        toast.dismiss('payment-verify');
        
        const errorMessage = error.response?.data?.message || error.message || 'Failed to verify payment';
        toast.error(errorMessage + '. Check "My Purchases" for status.');
        
        setTimeout(() => {
          router.push('/dashboard/services/my-purchases');
        }, 3000);
      }
    };

    handleCallback();
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gray-50/50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="mb-6">
            <div className="relative inline-block">
              <Loader2 className="h-16 w-16 animate-spin text-primary" />
              <CheckCircle2 className="h-6 w-6 text-green-500 absolute -bottom-1 -right-1 animate-pulse" />
            </div>
          </div>
          
          <h2 className="text-2xl font-semibold mb-3">Processing Payment</h2>
          <p className="text-sm text-muted-foreground mb-2">
            Please wait while we verify your payment...
          </p>
          <p className="text-xs text-gray-500">
            This may take a few seconds
          </p>

          <div className="mt-6 pt-6 border-t">
            <p className="text-xs text-gray-400">
              Do not close this window
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function PaymentCallbackPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50/50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    }>
      <PaymentCallbackContent />
    </Suspense>
  );
}
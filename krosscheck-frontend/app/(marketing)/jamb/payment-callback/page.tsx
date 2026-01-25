// app/jamb/payment-callback/page.tsx - FIXED
'use client';

import { useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Loader2, CheckCircle2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

function PaymentCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const handleCallback = () => {
      // Get reference from URL params
      const reference = searchParams.get('reference') || 
                        searchParams.get('trxref') ||
                        localStorage.getItem('pending_payment_reference');

      console.log('📦 Payment callback - reference:', reference);

      if (reference) {
        // Clear localStorage
        localStorage.removeItem('pending_payment_reference');
        
        // ✅ Redirect to success page (works for both guest & logged-in users)
        console.log('✅ Redirecting to success page:', `/jamb/receipt/${reference}`);
        router.push(`/jamb/receipt/${reference}`);
      } else {
        // No reference found - failed payment
        console.log('❌ No reference found, redirecting to checkout');
        router.push('/jamb/checkout?error=payment_failed');
      }
    };

    // Small delay to ensure params are loaded
    const timeout = setTimeout(handleCallback, 500);
    
    return () => clearTimeout(timeout);
  }, [searchParams, router]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md shadow-lg border-2 border-blue-100">
        <CardContent className="pt-8 pb-8 text-center">
          <div className="mb-6">
            <div className="relative inline-block">
              <Loader2 className="h-16 w-16 animate-spin text-blue-600" />
              <CheckCircle2 className="h-6 w-6 text-green-500 absolute -bottom-1 -right-1 animate-pulse" />
            </div>
          </div>
          
          <h2 className="text-2xl font-bold mb-3 text-gray-900">Processing Payment</h2>
          <p className="text-sm text-gray-600 mb-2">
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
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
      </div>
    }>
      <PaymentCallbackContent />
    </Suspense>
  );
}
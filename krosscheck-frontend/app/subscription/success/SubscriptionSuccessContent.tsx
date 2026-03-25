// app/subscription/success/SubscriptionSuccessContent.tsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { subscriptionService } from '@/lib/services/subscriptions';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, CheckCircle2, XCircle, ArrowLeft } from 'lucide-react';
import confetti from 'canvas-confetti';

export default function SubscriptionSuccessContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [verifying, setVerifying] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const reference = searchParams.get('reference');
  const trxref = searchParams.get('trxref'); // Paystack also sends this

  useEffect(() => {
    const verifyPayment = async () => {
      const paymentRef = reference || trxref;
      
      if (!paymentRef) {
        setError('No payment reference found');
        setVerifying(false);
        return;
      }

      try {
        console.log('🔍 Verifying payment:', paymentRef);
        
        // Try to verify the payment
        const result = await subscriptionService.verifyPayment(paymentRef);
        
        console.log('✅ Verification result:', result);
        
        if (result.status === 'verified' || result.status === 'already_verified') {
          setSuccess(true);
          
          // Trigger confetti
          confetti({
            particleCount: 100,
            spread: 70,
            origin: { y: 0.6 }
          });
        } else {
          // Payment is still processing
          setSuccess(true); // Still show success, just inform them
        }
      } catch (err: any) {
        console.error('❌ Verification error:', err);
        
        // Check if it's a pending/processing error
        if (err.message?.includes('pending') || err.message?.includes('processing')) {
          setSuccess(true); // Still show success, payment is processing
        } else {
          setError(err.message || 'Failed to verify payment');
        }
      } finally {
        setVerifying(false);
      }
    };

    verifyPayment();
  }, [reference, trxref]);

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white flex items-center justify-center p-4">
      <Card className="max-w-md w-full">
        <CardHeader className="text-center">
          {verifying ? (
            <>
              <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
              <CardTitle className="text-2xl">Verifying Payment</CardTitle>
              <CardDescription>
                Please wait while we verify your payment...
              </CardDescription>
            </>
          ) : success ? (
            <>
              <div className="mx-auto w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl">Payment Successful!</CardTitle>
              <CardDescription>
                Your subscription has been activated successfully.
              </CardDescription>
            </>
          ) : (
            <>
              <div className="mx-auto w-16 h-16 rounded-full bg-red-100 flex items-center justify-center mb-4">
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
              <CardTitle className="text-2xl">Payment Failed</CardTitle>
              <CardDescription>
                {error || 'An error occurred while processing your payment'}
              </CardDescription>
            </>
          )}
        </CardHeader>
        
        <CardContent className="text-center text-sm text-gray-600">
          {verifying ? (
            <p>This may take a few moments...</p>
          ) : success ? (
            <p>You can now access all the features included in your plan.</p>
          ) : (
            <p>Please try again or contact support if the problem persists.</p>
          )}
        </CardContent>
        
        <CardFooter className="flex justify-center gap-4">
          {!verifying && (
            <>
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard')}
              >
                Go to Dashboard
              </Button>
              <Button
                onClick={() => router.push('/dashboard/simulator/new')}
              >
                Start Simulating
              </Button>
            </>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
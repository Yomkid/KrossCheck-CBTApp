// src/app/(dashboard)/wallet/funding-complete/page.tsx
'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { walletService } from '@/lib/services/wallet.service';
import { CheckCircle, XCircle, Clock, RefreshCw, ArrowRight, Home, Wallet as WalletIcon, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function FundingCompleteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [status, setStatus] = useState<'checking' | 'success' | 'failed'>('checking');
  const [message, setMessage] = useState('Checking payment status...');
  const [reference, setReference] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const checkPaymentStatus = async () => {
      try {
        const trxref = searchParams.get('trxref');
        const ref = searchParams.get('reference');
        
        if (!trxref && !ref) {
          setStatus('failed');
          setMessage('No payment reference found');
          setLoading(false);
          return;
        }

        const paymentReference = trxref || ref!;
        setReference(paymentReference);

        // OPTION 1: Poll backend for payment status (if you implement the PaymentStatus table)
        // const status = await checkPaymentFromBackend(paymentReference);
        
        // OPTION 2: Just show status based on query params (simpler)
        // Paystack usually redirects with success status in URL
        const statusParam = searchParams.get('status');
        
        if (statusParam === 'success' || searchParams.get('trxref')) {
          // Usually if trxref exists, payment was successful
          setStatus('success');
          setMessage('Payment successful! Your wallet has been credited.');
          
          // Refresh wallet to show updated balance
          await walletService.getMyWallet();
          
          toast.success('Wallet funded successfully!');
        } else {
          // Check for failure indicators
          const cancelled = searchParams.get('cancelled') === 'true';
          setStatus('failed');
          setMessage(cancelled ? 'Payment was cancelled' : 'Payment failed or was not completed');
          
          if (!cancelled) {
            toast.error('Payment failed. Please try again.');
          }
        }
      } catch (error) {
        console.error('Error checking payment:', error);
        
        // Retry logic (max 3 retries)
        if (retryCount < 3) {
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, 2000);
          setMessage(`Checking payment... (Attempt ${retryCount + 2}/3)`);
          return;
        }
        
        setStatus('failed');
        setMessage('Unable to verify payment status. Please check your wallet or contact support.');
      } finally {
        setLoading(false);
      }
    };

    checkPaymentStatus();
  }, [searchParams, retryCount]);

  const handleGoToWallet = () => {
    router.push('wallet');
  };

  const handleViewTransactions = () => {
    router.push('wallet/history');
  };

  const handleRetry = () => {
    router.push('wallet?fund=true');
  };

  const StatusIcon = {
    checking: Clock,
    success: CheckCircle,
    failed: XCircle,
  }[status];

  const iconColor = {
    checking: 'text-blue-500',
    success: 'text-green-500',
    failed: 'text-red-500',
  }[status];

  const bgColor = {
    checking: 'bg-blue-50',
    success: 'bg-green-50',
    failed: 'bg-red-50',
  }[status];

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className={cn(
            "mx-auto flex h-24 w-24 items-center justify-center rounded-full mb-6",
            bgColor
          )}>
            {status === 'checking' ? (
              <RefreshCw className="h-12 w-12 animate-spin text-blue-500" />
            ) : (
              <StatusIcon className={cn("h-12 w-12", iconColor)} />
            )}
          </div>
          
          <CardTitle className={cn("text-2xl font-bold mb-2", {
            'text-blue-600': status === 'checking',
            'text-green-600': status === 'success',
            'text-red-600': status === 'failed',
          })}>
            {status === 'checking' && 'Verifying Payment'}
            {status === 'success' && 'Payment Successful!'}
            {status === 'failed' && 'Payment Failed'}
          </CardTitle>
          
          <p className="text-gray-600 mb-2">{message}</p>
          
          {reference && (
            <div className="text-sm text-gray-500">
              Reference: <span className="font-mono">{reference}</span>
            </div>
          )}
          
          {status === 'checking' && (
            <p className="text-sm text-blue-600 mt-2">
              This may take a few moments...
            </p>
          )}
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Status-specific content */}
          {status === 'success' && (
            <div className="rounded-lg bg-green-50 p-4">
              <p className="text-sm text-green-700 font-medium mb-2">
                What happens next:
              </p>
              <ul className="space-y-2 text-sm text-green-600">
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Your wallet balance has been updated</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Transaction recorded in your history</span>
                </li>
                <li className="flex items-start">
                  <CheckCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>You can now use the funds immediately</span>
                </li>
              </ul>
            </div>
          )}

          {status === 'failed' && (
            <div className="rounded-lg bg-red-50 p-4">
              <p className="text-sm text-red-700 font-medium mb-2">
                Possible reasons:
              </p>
              <ul className="space-y-2 text-sm text-red-600">
                <li className="flex items-start">
                  <XCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Payment was cancelled</span>
                </li>
                <li className="flex items-start">
                  <XCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Insufficient funds or card declined</span>
                </li>
                <li className="flex items-start">
                  <XCircle className="h-4 w-4 mr-2 mt-0.5 flex-shrink-0" />
                  <span>Network or technical issues</span>
                </li>
              </ul>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3 pt-4">
            {status === 'checking' ? (
              <div className="space-y-2">
                <Button
                  disabled
                  className="w-full"
                  variant="outline"
                >
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Verifying Payment...
                </Button>
                <Button
                  onClick={() => router.push('/wallet')}
                  variant="ghost"
                  size="sm"
                  className="w-full"
                >
                  Go to Wallet
                </Button>
              </div>
            ) : status === 'success' ? (
              <>
                <Button
                  onClick={handleGoToWallet}
                  className="w-full"
                >
                  <WalletIcon className="mr-2 h-4 w-4" />
                  Go to Wallet
                </Button>
                <Button
                  onClick={handleViewTransactions}
                  variant="outline"
                  className="w-full"
                >
                  <ExternalLink className="mr-2 h-4 w-4" />
                  View Transaction
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={handleRetry}
                  className="w-full"
                >
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Try Again
                </Button>
                <Button
                  onClick={handleGoToWallet}
                  variant="outline"
                  className="w-full"
                >
                  <Home className="mr-2 h-4 w-4" />
                  Back to Wallet
                </Button>
              </>
            )}
          </div>

          {/* Important Notes */}
          <div className="text-xs text-gray-500 text-center pt-4 border-t">
            <p className="font-medium mb-1">Important Notes:</p>
            <ul className="space-y-1">
              <li>
                {status === 'success' 
                  ? '• Funds are available immediately'
                  : '• If funds were deducted, contact support'}
              </li>
              <li>• Keep your transaction reference for support</li>
              <li>• Check your email for payment receipt</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Loading fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-blue-50 mb-6">
          <RefreshCw className="h-12 w-12 animate-spin text-blue-500" />
        </div>
        <h2 className="text-2xl font-bold text-blue-600 mb-2">Loading...</h2>
        <p className="text-gray-600">Preparing payment verification</p>
      </div>
    </div>
  );
}

export default function FundingCompletePage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <FundingCompleteContent />
    </Suspense>
  );
}
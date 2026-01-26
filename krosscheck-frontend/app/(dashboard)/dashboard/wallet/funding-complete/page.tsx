// src/app/(dashboard)/wallet/funding-complete/page.tsx
'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { walletService } from '@/lib/services/wallet.service';
import { 
  CheckCircle, 
  XCircle, 
  Clock, 
  RefreshCw, 
  ArrowRight, 
  Home, 
  Wallet as WalletIcon, 
  ExternalLink,
  History,
  Settings,
  User,
  PlusCircle,
  Receipt,
  CheckCircle2,
  AlertCircle,
  Download,
  Share2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

function FundingCompleteContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const [status, setStatus] = useState<'checking' | 'success' | 'failed'>('checking');
  const [message, setMessage] = useState('Checking payment status...');
  const [reference, setReference] = useState<string | null>(null);
  const [amount, setAmount] = useState<number>(0);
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

        // Get amount from URL params if available
        const amountParam = searchParams.get('amount');
        if (amountParam) {
          setAmount(parseFloat(amountParam));
        }

        // Check payment status
        const statusParam = searchParams.get('status');
        
        if (statusParam === 'success' || searchParams.get('trxref')) {
          setStatus('success');
          setMessage('Payment successful! Your wallet has been credited.');
          
          // Refresh wallet to show updated balance
          await walletService.getMyWallet();
          
          toast.success('Wallet funded successfully!');
        } else {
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

  const handleCopyReference = () => {
    if (reference) {
      navigator.clipboard.writeText(reference);
      toast.success('Reference copied to clipboard');
    }
  };

  const handleShare = async () => {
    if (reference) {
      const shareText = `Payment Reference: ${reference}\nStatus: ${status === 'success' ? 'Successful' : 'Failed'}`;
      
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Payment Receipt',
            text: shareText,
          });
        } catch (error) {
          handleCopyReference();
        }
      } else {
        handleCopyReference();
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
      <div className="container mx-auto px-0 sm:px-6 py-0 sm:py-6 max-w-2xl">
        
        {/* Main Card Container */}
        <div className="bg-white rounded-none sm:rounded-3xl shadow-none sm:shadow-xl overflow-hidden min-h-screen sm:min-h-0 pb-24 sm:pb-0">
          
          {/* Header Section */}
          <div className={cn(
            'px-5 sm:px-8 pt-8 sm:pt-12 pb-8 relative overflow-hidden',
            status === 'checking' && 'bg-slate-900',
            status === 'success' && 'bg-emerald-600',
            status === 'failed' && 'bg-red-600'
          )}>
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-white/10 rounded-full blur-2xl"></div>
            
            <div className="relative z-10 text-center">
              {/* Icon */}
              <div className={cn(
                'mx-auto flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-full mb-6',
                status === 'checking' && 'bg-white/20',
                status === 'success' && 'bg-white/20',
                status === 'failed' && 'bg-white/20'
              )}>
                {status === 'checking' && (
                  <RefreshCw className="h-10 w-10 sm:h-12 sm:w-12 animate-spin text-white" />
                )}
                {status === 'success' && (
                  <CheckCircle2 className="h-10 w-10 sm:h-12 sm:w-12 text-white" />
                )}
                {status === 'failed' && (
                  <XCircle className="h-10 w-10 sm:h-12 sm:w-12 text-white" />
                )}
              </div>
              
              {/* Title */}
              <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                {status === 'checking' && 'Verifying Payment'}
                {status === 'success' && 'Payment Successful!'}
                {status === 'failed' && 'Payment Failed'}
              </h1>
              
              {/* Message */}
              <p className="text-white/90 text-sm sm:text-base mb-4">
                {message}
              </p>

              {/* Amount - Success only */}
              {status === 'success' && amount > 0 && (
                <div className="inline-block bg-white/20 backdrop-blur-sm px-6 py-3 rounded-2xl border border-white/30 mb-4">
                  <p className="text-white/70 text-xs mb-1">Amount Funded</p>
                  <p className="text-2xl sm:text-3xl font-bold text-white">
                    {new Intl.NumberFormat('en-NG', {
                      style: 'currency',
                      currency: 'NGN',
                      minimumFractionDigits: 2
                    }).format(amount)}
                  </p>
                </div>
              )}
              
              {/* Reference */}
              {reference && (
                <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-sm px-4 py-2 rounded-full border border-white/20">
                  <span className="text-white/70 text-xs">Ref:</span>
                  <span className="font-mono text-white text-xs sm:text-sm">{reference}</span>
                  <button
                    onClick={handleCopyReference}
                    className="p-1 hover:bg-white/20 rounded-full transition-colors"
                  >
                    <Receipt className="h-3 w-3 text-white" />
                  </button>
                </div>
              )}
              
              {status === 'checking' && (
                <p className="text-white/70 text-sm mt-4">
                  This may take a few moments...
                </p>
              )}
            </div>
          </div>

          {/* Content Section */}
          <div className="px-5 sm:px-8 py-6 sm:py-8">
            
            {/* Status-specific content */}
            {status === 'success' && (
              <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-5 mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <p className="text-sm font-bold text-emerald-900">
                    What happens next:
                  </p>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-sm text-emerald-800">
                      Your wallet balance has been updated
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-sm text-emerald-800">
                      Transaction recorded in your history
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <CheckCircle className="h-4 w-4 text-emerald-600" />
                    </div>
                    <span className="text-sm text-emerald-800">
                      You can use the funds immediately
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {status === 'failed' && (
              <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5 mb-6">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="h-5 w-5 text-red-600" />
                  <p className="text-sm font-bold text-red-900">
                    Possible reasons:
                  </p>
                </div>
                <ul className="space-y-3">
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <XCircle className="h-4 w-4 text-red-600" />
                    </div>
                    <span className="text-sm text-red-800">
                      Payment was cancelled or declined
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <XCircle className="h-4 w-4 text-red-600" />
                    </div>
                    <span className="text-sm text-red-800">
                      Insufficient funds or card issues
                    </span>
                  </li>
                  <li className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <XCircle className="h-4 w-4 text-red-600" />
                    </div>
                    <span className="text-sm text-red-800">
                      Network or technical issues
                    </span>
                  </li>
                </ul>
              </div>
            )}

            {/* Quick Actions */}
            {status !== 'checking' && reference && (
              <div className="grid grid-cols-2 gap-3 mb-6">
                <button
                  onClick={handleCopyReference}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  <Receipt className="h-4 w-4 text-slate-700" />
                  <span className="text-sm font-semibold text-slate-900">Copy Ref</span>
                </button>
                <button
                  onClick={handleShare}
                  className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
                >
                  <Share2 className="h-4 w-4 text-slate-700" />
                  <span className="text-sm font-semibold text-slate-900">Share</span>
                </button>
              </div>
            )}

            {/* Action Buttons */}
            <div className="space-y-3">
              {status === 'checking' ? (
                <div className="space-y-3">
                  <Button
                    disabled
                    className="w-full bg-slate-300 text-slate-600 cursor-not-allowed"
                    size="lg"
                  >
                    <RefreshCw className="mr-2 h-5 w-5 animate-spin" />
                    Verifying Payment...
                  </Button>
                  <Button
                    onClick={() => router.push('/dashboard/wallet')}
                    variant="outline"
                    className="w-full border-slate-300"
                    size="lg"
                  >
                    Go to Wallet
                  </Button>
                </div>
              ) : status === 'success' ? (
                <>
                  <Button
                    onClick={() => router.push('/dashboard/wallet')}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white"
                    size="lg"
                  >
                    <WalletIcon className="mr-2 h-5 w-5" />
                    Go to Wallet
                  </Button>
                  <Button
                    onClick={() => router.push('/dashboard/wallet/transactions')}
                    variant="outline"
                    className="w-full border-slate-300"
                    size="lg"
                  >
                    <History className="mr-2 h-5 w-5" />
                    View Transaction History
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    onClick={() => router.push('/dashboard/wallet?fund=true')}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white"
                    size="lg"
                  >
                    <RefreshCw className="mr-2 h-5 w-5" />
                    Try Again
                  </Button>
                  <Button
                    onClick={() => router.push('/dashboard/wallet')}
                    variant="outline"
                    className="w-full border-slate-300"
                    size="lg"
                  >
                    <Home className="mr-2 h-5 w-5" />
                    Back to Wallet
                  </Button>
                  <Button
                    onClick={() => router.push('/support')}
                    variant="ghost"
                    className="w-full"
                    size="lg"
                  >
                    Contact Support
                  </Button>
                </>
              )}
            </div>

            {/* Important Notes */}
            <div className="mt-8 pt-6 border-t border-slate-200">
              <p className="text-xs font-semibold text-slate-700 mb-3 text-center">
                Important Information
              </p>
              <div className="bg-slate-50 rounded-xl p-4">
                <ul className="space-y-2 text-xs text-slate-600">
                  <li className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 flex-shrink-0"></div>
                    <span>
                      {status === 'success' 
                        ? 'Funds are available for immediate use'
                        : 'If funds were deducted, contact support immediately'}
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 flex-shrink-0"></div>
                    <span>Keep your transaction reference for support inquiries</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1 h-1 rounded-full bg-slate-400 mt-1.5 flex-shrink-0"></div>
                    <span>Check your email for payment receipt and confirmation</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom Navigation - Mobile Only */}
        <div className="sm:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 px-6 py-3 z-50">
          <div className="flex items-center justify-around">
            <button 
              onClick={() => router.push('/dashboard/wallet')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <WalletIcon className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Home</span>
            </button>
            <button 
              onClick={() => router.push('/dashboard/wallet/transactions')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <History className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">History</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/wallet')}
              className="flex flex-col items-center gap-1 -mt-8"
            >
              <div className="w-14 h-14 rounded-full bg-slate-900 flex items-center justify-center shadow-lg active:scale-95 transition-transform">
                <PlusCircle className="h-7 w-7 text-white" />
              </div>
            </button>
            <button
              onClick={() => router.push('/dashboard/services')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <Receipt className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Services</span>
            </button>
            <button
              onClick={() => router.push('/dashboard/profile')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <User className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Profile</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}

// Loading fallback
function LoadingFallback() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50 flex items-center justify-center p-4">
      <div className="text-center">
        <div className="mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-slate-100 mb-6">
          <RefreshCw className="h-12 w-12 animate-spin text-slate-600" />
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Loading...</h2>
        <p className="text-slate-600">Preparing payment verification</p>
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
// src/app/(dashboard)/wallet/transactions/[id]/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { walletService } from '@/lib/services/wallet.service';
import { WalletTransaction } from '@/lib/services/wallet.service';
import { 
  ArrowLeft, 
  Copy, 
  Download, 
  CheckCircle, 
  XCircle, 
  Clock,
  ArrowDownCircle,
  ArrowUpCircle,
  Receipt,
  History,
  Settings,
  User,
  Wallet as WalletIcon,
  PlusCircle,
  Share2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export default function TransactionDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const transactionId = params.id as string;
  
  const [transaction, setTransaction] = useState<WalletTransaction | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchTransaction();
  }, [transactionId]);

  const fetchTransaction = async () => {
    try {
      setLoading(true);
      const data = await walletService.getTransaction(transactionId);
      setTransaction(data);
    } catch (error) {
      console.error('Failed to fetch transaction:', error);
      toast.error('Transaction not found');
      router.push('/dashboard/wallet/transactions');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyReference = () => {
    if (transaction?.reference) {
      navigator.clipboard.writeText(transaction.reference);
      toast.success('Reference copied to clipboard');
    }
  };

  const handleShare = async () => {
    if (transaction) {
      const shareText = `Transaction: ${transaction.type}\nAmount: ${walletService.formatAmount(transaction.amount)}\nReference: ${transaction.reference}\nDate: ${new Date(transaction.createdAt).toLocaleString()}`;
      
      if (navigator.share) {
        try {
          await navigator.share({
            title: 'Transaction Details',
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

  const getStatusConfig = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'VENDED':
        return {
          icon: CheckCircle2,
          color: 'text-emerald-600',
          bgColor: 'bg-emerald-50',
          borderColor: 'border-emerald-200',
          label: 'Completed'
        };
      case 'FAILED':
        return {
          icon: XCircle,
          color: 'text-red-600',
          bgColor: 'bg-red-50',
          borderColor: 'border-red-200',
          label: 'Failed'
        };
      case 'PENDING':
        return {
          icon: Clock,
          color: 'text-yellow-600',
          bgColor: 'bg-yellow-50',
          borderColor: 'border-yellow-200',
          label: 'Pending'
        };
      default:
        return {
          icon: AlertCircle,
          color: 'text-gray-600',
          bgColor: 'bg-gray-50',
          borderColor: 'border-gray-200',
          label: status
        };
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
        <div className="container mx-auto px-0 sm:px-6 py-0 sm:py-6 max-w-4xl">
          <div className="bg-white rounded-none sm:rounded-3xl shadow-none sm:shadow-xl overflow-hidden min-h-screen sm:min-h-0">
            <div className="bg-slate-900 px-5 sm:px-8 pt-6 pb-8">
              <div className="animate-pulse">
                <div className="h-8 bg-white/10 rounded-lg w-32 mb-6"></div>
                <div className="h-12 bg-white/10 rounded-lg w-48"></div>
              </div>
            </div>
            <div className="p-5 sm:p-8 animate-pulse space-y-4">
              <div className="h-32 bg-slate-100 rounded-2xl"></div>
              <div className="h-24 bg-slate-100 rounded-2xl"></div>
              <div className="h-48 bg-slate-100 rounded-2xl"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="bg-slate-100 rounded-full p-6 w-fit mx-auto mb-4">
            <Receipt className="h-12 w-12 text-slate-400" />
          </div>
          <h3 className="text-xl font-bold text-slate-900 mb-2">Transaction not found</h3>
          <p className="text-slate-500 mb-6">This transaction doesn't exist or has been removed</p>
          <Button 
            onClick={() => router.push('/dashboard/wallet/transactions')}
            className="bg-slate-900 text-white hover:bg-slate-800"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to History
          </Button>
        </div>
      </div>
    );
  }

  const isCredit = transaction.type === 'CREDIT';
  const statusConfig = getStatusConfig(transaction.status);
  const StatusIcon = statusConfig.icon;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-slate-50 to-indigo-50">
      <div className="container mx-auto px-0 sm:px-6 py-0 sm:py-6 max-w-4xl">
        
        {/* Main Card Container */}
        <div className="bg-white rounded-none sm:rounded-3xl shadow-none sm:shadow-xl overflow-hidden min-h-screen sm:min-h-0 pb-24 sm:pb-0">
          
          {/* Header - Slate Background */}
          <div className="bg-slate-900 px-5 sm:px-8 pt-6 sm:pt-8 pb-8 sm:pb-12 relative overflow-hidden">
            {/* Decorative circles */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-white/5 rounded-full blur-3xl"></div>
            <div className="absolute -bottom-10 -left-10 w-48 h-48 bg-slate-700/30 rounded-full blur-2xl"></div>
            
            {/* Back Button */}
            <button
              onClick={() => router.back()}
              className="flex items-center gap-2 text-white/70 hover:text-white mb-6 sm:mb-8 transition-colors relative z-10"
            >
              <ArrowLeft className="h-5 w-5" />
              <span className="text-sm font-medium">Back</span>
            </button>

            {/* Transaction Header */}
            <div className="relative z-10">
              <p className="text-white/70 text-sm mb-2">Transaction Details</p>
              <div className="flex items-baseline gap-3 mb-4">
                <h1 className="text-4xl sm:text-5xl font-bold text-white">
                  {isCredit ? '+' : '-'}{walletService.formatAmount(transaction.amount)}
                </h1>
              </div>

              {/* Type & Category */}
              <div className="flex items-center gap-3">
                <div className={cn(
                  'flex items-center gap-2 px-3 py-1.5 rounded-full',
                  isCredit ? 'bg-emerald-500/20 text-emerald-300' : 'bg-red-500/20 text-red-300'
                )}>
                  {isCredit ? (
                    <ArrowDownCircle className="h-4 w-4" />
                  ) : (
                    <ArrowUpCircle className="h-4 w-4" />
                  )}
                  <span className="text-sm font-semibold">{transaction.type}</span>
                </div>
                <div className="px-3 py-1.5 bg-white/10 rounded-full">
                  <span className="text-sm font-medium text-white/90">
                    {transaction.category.replace('_', ' ')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Content - White Section */}
          <div className="bg-white rounded-t-[32px] sm:rounded-t-[36px] -mt-6 relative z-20 px-5 sm:px-8 pt-6 sm:pt-8 pb-6">
            
            {/* Status Card */}
            <div className={cn(
              'p-4 rounded-2xl border-2 mb-6',
              statusConfig.bgColor,
              statusConfig.borderColor
            )}>
              <div className="flex items-center gap-3">
                <div className={cn(
                  'w-10 h-10 rounded-full flex items-center justify-center',
                  isCredit ? 'bg-emerald-100' : 'bg-slate-100'
                )}>
                  <StatusIcon className={cn('h-5 w-5', statusConfig.color)} />
                </div>
                <div>
                  <p className={cn('text-sm font-medium', statusConfig.color)}>
                    Transaction Status
                  </p>
                  <p className={cn('text-lg font-bold', statusConfig.color)}>
                    {statusConfig.label}
                  </p>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-2 gap-3 mb-6">
              <button
                onClick={handleCopyReference}
                className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors"
              >
                <Copy className="h-4 w-4 text-slate-700" />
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

            {/* Details Section */}
            <div className="space-y-4 mb-6">
              <h3 className="text-lg font-bold text-slate-900">Transaction Information</h3>
              
              <div className="space-y-3">
                {/* Reference */}
                <div className="flex items-start justify-between py-3 border-b border-slate-100">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Reference Number</p>
                    <p className="text-sm font-mono font-semibold text-slate-900">
                      {transaction.reference}
                    </p>
                  </div>
                  <button
                    onClick={handleCopyReference}
                    className="p-2 hover:bg-slate-100 rounded-lg transition-colors"
                  >
                    <Copy className="h-4 w-4 text-slate-600" />
                  </button>
                </div>

                {/* Date & Time */}
                <div className="py-3 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Date & Time</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {new Date(transaction.createdAt).toLocaleDateString('en-US', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                    })}
                  </p>
                  <p className="text-sm text-slate-600 mt-0.5">
                    {new Date(transaction.createdAt).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>

                {/* Balance Before */}
                <div className="py-3 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Balance Before</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {walletService.formatAmount(transaction.balanceBefore)}
                  </p>
                </div>

                {/* Balance After */}
                <div className="py-3 border-b border-slate-100">
                  <p className="text-xs text-slate-500 mb-1">Balance After</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {walletService.formatAmount(transaction.balanceAfter)}
                  </p>
                </div>

                {/* Description/Narration */}
                {transaction.narration && (
                  <div className="py-3 border-b border-slate-100">
                    <p className="text-xs text-slate-500 mb-1">Description</p>
                    <p className="text-sm font-semibold text-slate-900">
                      {transaction.narration}
                    </p>
                  </div>
                )}

                {/* Category */}
                <div className="py-3">
                  <p className="text-xs text-slate-500 mb-1">Category</p>
                  <p className="text-sm font-semibold text-slate-900">
                    {transaction.category.replace('_', ' ')}
                  </p>
                </div>
              </div>
            </div>

            {/* Additional Information */}
            {transaction.meta && Object.keys(transaction.meta).length > 0 && (
              <div className="mb-6">
                <h3 className="text-lg font-bold text-slate-900 mb-3">Additional Details</h3>
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
                  <pre className="text-xs text-slate-700 whitespace-pre-wrap overflow-x-auto">
                    {JSON.stringify(transaction.meta, null, 2)}
                  </pre>
                </div>
              </div>
            )}

            {/* Failed Transaction Actions */}
            {transaction.status === 'FAILED' && (
              <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-5">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <AlertCircle className="h-5 w-5 text-red-600" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900 mb-1">This transaction failed</p>
                    <p className="text-sm text-slate-600">
                      If this was a payment, you may want to retry or contact support for assistance
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <Button 
                    onClick={() => router.push('/dashboard/wallet')}
                    className="flex-1 bg-slate-900 text-white hover:bg-slate-800"
                  >
                    Fund Wallet
                  </Button>
                  <Button 
                    onClick={() => router.push('/support')}
                    variant="outline"
                    className="flex-1 border-slate-300"
                  >
                    Get Help
                  </Button>
                </div>
              </div>
            )}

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
              className="flex flex-col items-center gap-1 text-slate-900"
            >
              <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center">
                <History className="h-5 w-5" />
              </div>
              <span className="text-xs font-semibold">History</span>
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
              onClick={() => router.push('/pin-purchase')}
              className="flex flex-col items-center gap-1 text-slate-400"
            >
              <div className="w-10 h-10 rounded-full flex items-center justify-center">
                <Receipt className="h-5 w-5" />
              </div>
              <span className="text-xs font-medium">Services</span>
            </button>
            <button
              onClick={() => router.push('/settings')}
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
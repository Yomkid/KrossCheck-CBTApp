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
  Receipt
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
      router.push('wallet/history');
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PAID':
      case 'VENDED':
        return CheckCircle;
      case 'FAILED':
        return XCircle;
      default:
        return Clock;
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-gray-200 rounded w-1/3"></div>
          <div className="h-64 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  if (!transaction) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center py-12">
          <Receipt className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <h3 className="text-lg font-medium mb-2">Transaction not found</h3>
          <Button onClick={() => router.push('wallet/history')}>
            Back to History
          </Button>
        </div>
      </div>
    );
  }

  const StatusIcon = getStatusIcon(transaction.status);
  const isCredit = transaction.type === 'CREDIT';

  return (
    <div className="container mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <Button
          variant="ghost"
          onClick={() => router.push('wallet/history')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to History
        </Button>
        
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyReference}
          >
            <Copy className="h-4 w-4 mr-2" />
            Copy Reference
          </Button>
          <Button variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Download Receipt
          </Button>
        </div>
      </div>

      <div className="max-w-2xl mx-auto">
        {/* Transaction Card */}
        <Card className="mb-6">
          <CardContent className="p-6">
            {/* Amount */}
            <div className="text-center mb-8">
              <div className={cn(
                'text-4xl font-bold mb-2',
                isCredit ? 'text-green-600' : 'text-red-600'
              )}>
                {isCredit ? '+' : '-'}{walletService.formatAmount(transaction.amount)}
              </div>
              <div className="flex items-center justify-center gap-2">
                {isCredit ? (
                  <ArrowDownCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <ArrowUpCircle className="h-5 w-5 text-red-600" />
                )}
                <span className="text-lg font-medium">
                  {transaction.type} • {transaction.category.replace('_', ' ')}
                </span>
              </div>
            </div>

            {/* Status */}
            <div className="flex items-center justify-center gap-2 mb-8 p-4 bg-gray-50 rounded-lg">
              <StatusIcon className={cn('h-5 w-5', {
                'text-green-600': transaction.status === 'PAID' || transaction.status === 'VENDED',
                'text-red-600': transaction.status === 'FAILED',
                'text-yellow-600': transaction.status === 'PENDING',
              })} />
              <span className="font-medium">{transaction.status}</span>
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Reference</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-medium">{transaction.reference}</p>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-8 w-8"
                      onClick={handleCopyReference}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-1">Date & Time</p>
                  <p className="font-medium">
                    {new Date(transaction.createdAt).toLocaleString()}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-1">Category</p>
                  <p className="font-medium">
                    {transaction.category.replace('_', ' ')}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500 mb-1">Balance Before</p>
                  <p className="font-medium">
                    {walletService.formatAmount(transaction.balanceBefore)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-gray-500 mb-1">Balance After</p>
                  <p className="font-medium">
                    {walletService.formatAmount(transaction.balanceAfter)}
                  </p>
                </div>

                {transaction.narration && (
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Description</p>
                    <p className="font-medium">{transaction.narration}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Metadata */}
            {transaction.meta && Object.keys(transaction.meta).length > 0 && (
              <div className="mt-8 pt-6 border-t">
                <p className="text-sm font-medium mb-3">Additional Information</p>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <pre className="text-sm whitespace-pre-wrap">
                    {JSON.stringify(transaction.meta, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Actions */}
        {transaction.status === 'FAILED' && (
          <Card>
            <CardContent className="p-6">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <div>
                  <p className="font-medium mb-1">This transaction failed</p>
                  <p className="text-sm text-gray-500">
                    If this was a payment, you may want to retry
                  </p>
                </div>
                <div className="flex gap-3">
                  <Button variant="outline" onClick={() => router.push('wallet')}>
                    Fund Wallet
                  </Button>
                  <Button onClick={() => router.push('/support')}>
                    Contact Support
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
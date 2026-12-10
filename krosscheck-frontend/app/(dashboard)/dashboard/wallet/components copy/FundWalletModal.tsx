// src/components/wallet/FundWalletModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet } from '@/lib/services/wallet.service';
import { walletService } from '@/lib/services/wallet.service';
import { Loader2, CreditCard, Wallet as WalletIcon } from 'lucide-react';
import { toast } from 'sonner';

interface FundWalletModalProps {
  wallet: Wallet;
  onClose: () => void;
  onSuccess: () => void;
}

const AMOUNT_OPTIONS = [1000, 5000, 10000, 20000, 50000];

export function FundWalletModal({ wallet, onClose, onSuccess }: FundWalletModalProps) {
  const [amount, setAmount] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState<'paystack'>('paystack');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    const fundAmount = customAmount || amount;
    if (!fundAmount || parseFloat(fundAmount) <= 0) {
      toast.error('Please enter a valid amount');
      return;
    }

    if (parseFloat(fundAmount) > wallet.maxTransaction) {
      toast.error(`Amount exceeds maximum transaction limit of ${walletService.formatAmount(wallet.maxTransaction)}`);
      return;
    }

    setLoading(true);
    
    try {
      const response = await walletService.fundWallet({
        amount: parseFloat(fundAmount),
        callbackUrl: `${window.location.origin}/dashboard/wallet/funding-complete`,
      });
      
      // Redirect to Paystack payment page
      window.location.href = response.authorizationUrl;
      
      // We'll handle success via webhook
      toast.success('Redirecting to payment gateway...');
    } catch (error: any) {
      console.error('Funding failed:', error);
      toast.error(error.message || 'Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  const handleAmountSelect = (value: number) => {
    setAmount(value.toString());
    setCustomAmount('');
  };

  const handleCustomAmountChange = (value: string) => {
    setCustomAmount(value);
    setAmount('');
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <WalletIcon className="h-5 w-5" />
            Fund Wallet
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Current Balance */}
          <div className="p-4 bg-gray-50 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Current Balance</span>
              <span className="text-2xl font-bold">
                {walletService.formatAmount(wallet.balance)}
              </span>
            </div>
            <div className="mt-2 text-sm text-gray-500">
              Maximum per transaction: {walletService.formatAmount(wallet.maxTransaction)}
            </div>
          </div>

          {/* Amount Selection */}
          <div className="space-y-4">
            <Label>Select Amount (₦)</Label>
            
            {/* Quick Amounts */}
            <div className="grid grid-cols-3 gap-2">
              {AMOUNT_OPTIONS.map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant={amount === option.toString() ? 'default' : 'outline'}
                  className="h-12"
                  onClick={() => handleAmountSelect(option)}
                >
                  {walletService.formatAmount(option)}
                </Button>
              ))}
            </div>

            {/* Custom Amount */}
            <div>
              <Label htmlFor="customAmount">Or enter custom amount</Label>
              <Input
                id="customAmount"
                type="number"
                placeholder="Enter amount"
                value={customAmount}
                onChange={(e) => handleCustomAmountChange(e.target.value)}
                min="100"
                max={wallet.maxTransaction}
                step="100"
                className="mt-2"
              />
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-3">
            <Label>Payment Method</Label>
            <div className="flex items-center space-x-2 p-4 border rounded-lg">
              <CreditCard className="h-5 w-5" />
              <div className="flex-1">
                <p className="font-medium">Paystack</p>
                <p className="text-sm text-gray-500">Pay with card, bank transfer, or USSD</p>
              </div>
              <div className="h-4 w-4 rounded-full border-2 border-primary bg-primary"></div>
            </div>
          </div>

          {/* Summary */}
          <div className="p-4 bg-primary/5 rounded-lg">
            <div className="flex justify-between mb-2">
              <span className="text-gray-600">Amount</span>
              <span className="font-medium">
                {walletService.formatAmount(parseFloat(customAmount || amount || '0'))}
              </span>
            </div>
            <div className="flex justify-between text-sm text-gray-500">
              <span>New Balance</span>
              <span>
                {walletService.formatAmount(
                  wallet.balance + parseFloat(customAmount || amount || '0')
                )}
              </span>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || (!amount && !customAmount)}
              className="flex-1"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <CreditCard className="mr-2 h-4 w-4" />
                  Continue to Payment
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
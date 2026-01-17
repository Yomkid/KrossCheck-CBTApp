// src/components/wallet/FundWalletModal.tsx
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet } from '@/lib/services/wallet.service';
import { walletService } from '@/lib/services/wallet.service';
import { Loader2, CreditCard, Wallet as WalletIcon, Plus, ArrowRight, Shield } from 'lucide-react';
import { toast } from 'sonner';

interface FundWalletModalProps {
  wallet: Wallet;
  onClose: () => void;
  onSuccess: () => void;
}

const AMOUNT_OPTIONS = [1000, 5000, 10000, 20000, 50000];

// Format number with commas
const formatNumberWithCommas = (value: string): string => {
  // Remove all non-digits
  const numbers = value.replace(/\D/g, '');
  if (!numbers) return '';
  
  // Add commas
  return numbers.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
};

// Parse formatted number back to number
const parseFormattedNumber = (value: string): number => {
  return parseFloat(value.replace(/,/g, '')) || 0;
};

export function FundWalletModal({ wallet, onClose, onSuccess }: FundWalletModalProps) {
  const [amount, setAmount] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [customAmountDisplay, setCustomAmountDisplay] = useState('');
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
        callbackUrl: `${window.location.origin}/dashboard/wallet/funding-complete`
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
    setCustomAmountDisplay('');
  };

  const handleCustomAmountChange = (value: string) => {
    const formatted = formatNumberWithCommas(value);
    const numericValue = parseFormattedNumber(formatted);
    
    setCustomAmountDisplay(formatted);
    setCustomAmount(numericValue.toString());
    setAmount('');
  };

  const selectedAmount = parseFloat(customAmount || amount || '0');
  const newBalance = wallet.balance + selectedAmount;


  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-slate-200 pb-4 sticky top-0 bg-white z-10">
          <DialogTitle className="flex items-center gap-3 text-xl">
            <div className="bg-slate-900 text-white rounded-xl p-2">
              <WalletIcon className="h-5 w-5" />
            </div>
            Add Money to Wallet
          </DialogTitle>
          <p className="text-sm text-slate-500 mt-2">
            Fund your wallet securely with Paystack
          </p>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5 pt-4 pb-2">{/* Current Balance Card */}
          <div className="relative overflow-hidden rounded-2xl bg-slate-900 p-5">
            <div className="absolute inset-0 opacity-5">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white blur-2xl"></div>
              <div className="absolute -left-10 -bottom-10 h-40 w-40 rounded-full bg-white blur-2xl"></div>
            </div>
            
            <div className="relative z-10">
              <p className="text-slate-400 text-xs uppercase tracking-wider mb-2">
                Current Balance
              </p>
              <p className="text-2xl md:text-3xl font-bold text-white mb-3">
                {walletService.formatAmount(wallet.balance)}
              </p>
              
              <div className="flex items-center gap-2 text-slate-300 text-xs md:text-sm">
                <Shield className="h-3.5 w-3.5 md:h-4 md:w-4" />
                <span>Max per transaction: {walletService.formatAmount(wallet.maxTransaction)}</span>
              </div>
            </div>
          </div>

          {/* Amount Selection */}
          <div className="space-y-3">
            <Label className="text-slate-900 font-medium">Select Amount</Label>
            
            {/* Quick Amount Buttons */}
            <div className="grid grid-cols-3 gap-2">
              {AMOUNT_OPTIONS.map((option) => (
                <Button
                  key={option}
                  type="button"
                  variant="outline"
                  className={`h-12 md:h-14 text-sm md:text-base font-semibold transition-all ${
                    amount === option.toString()
                      ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                      : 'border-slate-200 hover:border-slate-900 hover:bg-slate-50'
                  }`}
                  onClick={() => handleAmountSelect(option)}
                >
                  {new Intl.NumberFormat('en-NG', {
                    style: 'currency',
                    currency: 'NGN',
                    minimumFractionDigits: 0
                  }).format(option)}
                </Button>
              ))}
            </div>

            {/* Custom Amount Input */}
            <div className="space-y-2">
              <Label htmlFor="customAmount" className="text-slate-600 text-sm">
                Or enter a custom amount
              </Label>
              <div className="relative">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 font-medium">
                  ₦
                </div>
                <Input
                  id="customAmount"
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={customAmountDisplay}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  className="pl-8 h-12 md:h-14 text-base md:text-lg font-semibold border-slate-200 focus:border-slate-900 rounded-xl [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
              </div>
            </div>
          </div>

          {/* Payment Method */}
          <div className="space-y-3">
            <Label className="text-slate-900 font-medium">Payment Method</Label>
            <div className="relative border-2 border-slate-900 rounded-xl p-3 md:p-4 bg-slate-50">
              <div className="flex items-center gap-3">
                <div className="bg-slate-900 text-white rounded-lg p-2">
                  <CreditCard className="h-4 w-4 md:h-5 md:w-5" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-slate-900 text-sm md:text-base">Paystack</p>
                  <p className="text-xs md:text-sm text-slate-600">Card • Bank Transfer • USSD</p>
                </div>
                <div className="flex items-center justify-center h-5 w-5 rounded-full border-2 border-slate-900">
                  <div className="h-2.5 w-2.5 rounded-full bg-slate-900"></div>
                </div>
              </div>
              
              {/* Security Badge */}
              <div className="mt-2 md:mt-3 pt-2 md:pt-3 border-t border-slate-200">
                <div className="flex items-center gap-2 text-xs text-slate-600">
                  <Shield className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Secured by Paystack • PCI DSS Compliant</span>
                </div>
              </div>
            </div>
          </div>

          {/* Transaction Summary */}
          {selectedAmount > 0 && (
            <div className="bg-slate-50 rounded-xl p-3 md:p-4 space-y-2 md:space-y-3 border border-slate-200">
              <div className="flex justify-between items-center">
                <span className="text-slate-600 text-xs md:text-sm">Amount to add</span>
                <span className="font-semibold text-slate-900 text-sm md:text-base">
                  {walletService.formatAmount(selectedAmount)}
                </span>
              </div>
              
              <div className="flex items-center justify-center py-1 md:py-2">
                <Plus className="h-4 w-4 text-slate-400" />
              </div>
              
              <div className="flex justify-between items-center pt-2 md:pt-3 border-t border-slate-200">
                <span className="text-slate-900 font-medium text-sm md:text-base">New Balance</span>
                <span className="text-lg md:text-xl font-bold text-emerald-600">
                  {walletService.formatAmount(newBalance)}
                </span>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1 h-11 md:h-12 rounded-xl border-slate-200 hover:bg-slate-50 text-sm md:text-base"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={loading || selectedAmount === 0}
              className="flex-1 h-11 md:h-12 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold disabled:opacity-50 text-sm md:text-base"
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  Continue
                  <ArrowRight className="ml-2 h-4 w-4" />
                </>
              )}
            </Button>
          </div>

          {/* Info Text */}
          <p className="text-xs text-center text-slate-500 pb-2">
            You'll be redirected to Paystack to complete your payment securely
          </p>
        </form>
      </DialogContent>
    </Dialog>
  );
}
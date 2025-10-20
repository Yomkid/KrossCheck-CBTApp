'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  FileText,
  Star,
  Lock,
  CheckCircle2,
  Loader2,
  CreditCard,
  ExternalLink,
  MoreVertical,
  Trash2,
  Edit,
  ArrowRight
} from 'lucide-react';
import { Sector, SectorType } from '@/types/sector';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import {
  subscriptionService,
  Plan
} from '@/lib/services/subscriptions';

interface Props {
  sector: Sector;
  onDelete: (id: string) => void;
  onEdit?: (sector: Sector) => void;
  onSubscriptionChange?: () => void;
}

export const SectorCard: React.FC<Props> = ({
  sector,
  onDelete,
  onEdit,
  onSubscriptionChange
}) => {
  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [checkingSubscription, setCheckingSubscription] = useState(true);
  const [freePlan, setFreePlan] = useState<Plan | null>(null);
  const [premiumPlan, setPremiumPlan] = useState<Plan | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'redirecting' | 'processing' | 'success' | 'error'>('idle');
  const [paymentMessage, setPaymentMessage] = useState('');
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentWindow, setPaymentWindow] = useState<Window | null>(null);
  const router = useRouter();

  useEffect(() => {
    initializeData();
  }, [sector.id]);

  const initializeData = async () => {
    try {
      setCheckingSubscription(true);
      const [free, premium, isSubscribed] = await Promise.all([
        subscriptionService.getFreePlan(),
        subscriptionService.getPremiumPlan(),
        subscriptionService.checkAccess(sector.id)
      ]);

      setFreePlan(free);
      setPremiumPlan(premium);
      setSubscribed(isSubscribed.hasAccess);
    } catch (error) {
      console.error('Failed to initialize data:', error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleCardClick = () => {
    if (paymentStatus !== 'processing') {
      router.push(`/dashboard/sectors/${sector.id}`);
    }
  };

  const handleSubscription = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (loading || paymentStatus === 'processing') return;

    setLoading(true);
    setPaymentStatus('idle');
    setPaymentMessage('');

    try {
      if (subscribed) {
        alert('Unsubscribe feature coming soon!');
        return;
      }

      let planToUse: Plan | null = null;

      if (sector.isPremium) {
        planToUse = await subscriptionService.getPremiumPlan();
        if (!planToUse) {
          planToUse = await subscriptionService.getAnyActivePlan();
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      } else {
        planToUse = await subscriptionService.getFreePlan();
        if (!planToUse) {
          planToUse = await subscriptionService.getAnyActivePlan();
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      }

      await subscriptionService.subscribeToSector(
        sector.id,
        planToUse.id,
        {
          onPaymentRedirect: (url, reference) => {
            setPaymentStatus('redirecting');
            setPaymentMessage('Opening payment gateway...');
          },
          onPaymentPending: (reference) => {
            setPaymentStatus('processing');
            setPaymentMessage('Payment pending...');
          },
          onPaymentSuccess: (result) => {
            setPaymentStatus('success');
            setPaymentMessage(result.message);
            setSubscribed(true);
            onSubscriptionChange?.();
          },
          onPaymentError: (error) => {
            setPaymentStatus('error');
            setPaymentMessage(error);
          }
        }
      );

    } catch (error: any) {
      const errorMessage = error.message || 'Subscription failed. Please try again.';
      setPaymentStatus('error');
      setPaymentMessage(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleClosePaymentDialog = () => {
    if (paymentStatus === 'processing') {
      const confirmClose = window.confirm(
        'Payment is still processing. Are you sure you want to close? You can check your subscriptions page later.'
      );
      if (!confirmClose) return;
    }

    setShowPaymentDialog(false);
    setPaymentStatus('idle');
    setPaymentMessage('');

    if (paymentWindow && !paymentWindow.closed) {
      paymentWindow.close();
    }

    subscriptionService.cancelPaymentFlow();
  };

  const handleRetryPayment = () => {
    setPaymentStatus('idle');
    setPaymentMessage('');
    setShowPaymentDialog(false);
  };

  const handleDelete = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(sector.id);
  };

  const handleEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onEdit) onEdit(sector);
  };

  const getSubscriptionButtonText = () => {
    if (subscribed) return 'Access';
    if (paymentStatus === 'processing') return 'Processing...';
    if (paymentStatus === 'redirecting') return 'Redirecting...';
    if (sector.isPremium && premiumPlan) return `₦${(Number(premiumPlan.price)).toLocaleString()}`;
    if (!sector.isPremium && freePlan) return 'Free Access';
    return 'Subscribe';
  };

  const getCardGradient = () => {
    if (subscribed) return 'from-green-50 to-emerald-100 border-green-200';
    if (sector.isPremium) return 'from-purple-50 to-indigo-100 border-purple-200';
    return 'from-blue-50 to-cyan-100 border-blue-200';
  };

  const getIconGradient = () => {
    if (subscribed) return 'from-green-500 to-emerald-600';
    if (sector.isPremium) return 'from-purple-500 to-indigo-600';
    return 'from-blue-500 to-cyan-600';
  };

  const getButtonStyle = () => {
    if (subscribed) return 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white';
    if (sector.isPremium) return 'bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-600 hover:to-indigo-700 text-white';
    return 'bg-gradient-to-r from-blue-500 to-cyan-600 hover:from-blue-600 hover:to-cyan-700 text-white';
  };

  if (checkingSubscription) {
    return (
      <Card className="animate-pulse bg-gradient-to-br from-gray-50 to-gray-100 border-0 shadow-sm">
        <div className="flex items-center gap-4 p-5">
          <div className="w-14 h-14 bg-gray-200 rounded-xl flex-shrink-0"></div>
          <div className="flex-1 space-y-2">
            <div className="h-5 bg-gray-200 rounded w-3/4"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card
        onClick={handleCardClick}
        className={`relative overflow-hidden transition-all duration-300 cursor-pointer group border-0 shadow-sm hover:shadow-md bg-gradient-to-br ${getCardGradient()} ${
          paymentStatus === 'processing' ? 'opacity-80' : ''
        }`}
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-gradient-to-br from-white to-transparent"></div>
          <div className="absolute bottom-0 right-0 w-32 h-32 bg-gradient-to-tl from-current to-transparent rounded-full -mr-16 -mb-16"></div>
        </div>

        {/* Processing Overlay */}
        {paymentStatus === 'processing' && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-20 rounded-lg">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-900">Processing Payment...</p>
            </div>
          </div>
        )}

        <div className="relative z-10 p-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            {/* Icon */}
            <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${getIconGradient()} flex items-center justify-center flex-shrink-0 shadow-md relative`}>
              {sector.imageUrl ? (
                <img
                  src={sector.imageUrl}
                  alt={sector.name}
                  className="w-full h-full object-cover rounded-xl"
                />
              ) : (
                <Building2 className="w-6 h-6 text-white" />
              )}
              
              {/* Subscribed Badge */}
              {subscribed && (
                <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1 shadow-sm">
                  <CheckCircle2 className="w-3 h-3 text-white" />
                </div>
              )}
            </div>

            {/* Actions Dropdown */}
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-white/80 hover:bg-white shadow-sm"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {onEdit && (
                  <DropdownMenuItem onClick={handleEdit}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleDelete} className="text-red-600">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Content */}
          <div className="space-y-3">
            {/* Title */}
            <h3 className="font-semibold text-gray-900 text-lg leading-tight group-hover:text-blue-700 transition-colors line-clamp-2">
              {sector.name}
            </h3>

            {/* Description */}
            <p className="text-sm text-gray-600 leading-relaxed line-clamp-3">
              {sector.description || 'Practice using the exam settings and tools with comprehensive study materials and real-time feedback system.'}
            </p>

            {/* Stats and Badges */}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-4 text-xs text-gray-500">
                <span className="flex items-center gap-1.5 bg-white/50 px-2 py-1 rounded-full">
                  <Users className="w-3.5 h-3.5" />
                  {sector.subscriberCount || 0}
                </span>
                <span className="flex items-center gap-1.5 bg-white/50 px-2 py-1 rounded-full">
                  <FileText className="w-3.5 h-3.5" />
                  {sector.examCount || 0}
                </span>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-1.5">
                {sector.isPremium && (
                  <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-xs px-2 py-1 shadow-sm">
                    <Star className="w-3 h-3 mr-1 fill-white" />
                    Premium
                  </Badge>
                )}
                {sector.isRestricted && (
                  <Badge variant="secondary" className="bg-red-100 text-red-700 border-red-200 text-xs px-2 py-1">
                    <Lock className="w-3 h-3 mr-1" />
                    Restricted
                  </Badge>
                )}
              </div>
            </div>

            {/* Action Button */}
            <div className="flex items-center justify-between pt-2">
              <Button
                onClick={handleSubscription}
                disabled={loading || paymentStatus === 'processing' || (!freePlan && !premiumPlan)}
                size="sm"
                className={`${getButtonStyle()} transition-all duration-200 shadow-sm hover:shadow-md font-medium px-4 py-2 text-sm ${
                  (loading || paymentStatus === 'processing') ? 'opacity-50 cursor-not-allowed' : ''
                }`}
              >
                {loading || paymentStatus === 'processing' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin mr-1.5" />
                ) : subscribed ? (
                  <ArrowRight className="h-3.5 w-3.5 mr-1.5" />
                ) : (
                  <CreditCard className="h-3.5 w-3.5 mr-1.5" />
                )}
                {getSubscriptionButtonText()}
              </Button>

              {/* Price for premium */}
              {sector.isPremium && !subscribed && premiumPlan && (
                <div className="text-xs text-gray-500 bg-white/50 px-2 py-1 rounded-full">
                  per month
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Payment Status Message */}
        {paymentMessage && (
          <div className={`px-5 pb-4 text-xs ${
            paymentStatus === 'success' ? 'text-green-700' :
            paymentStatus === 'error' ? 'text-red-700' :
            'text-blue-700'
          }`}>
            {paymentMessage}
          </div>
        )}
      </Card>

      {/* Payment Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={handleClosePaymentDialog}>
        <DialogContent className="sm:max-w-md border-0 shadow-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="h-5 w-5" />
              Complete Your Payment
            </DialogTitle>
            <DialogDescription className="text-sm">
              Please complete the payment in the popup window to access this content.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-blue-900">{sector.name}</p>
                  <p className="text-sm text-blue-700">
                    {sector.isPremium && premiumPlan
                      ? `₦${(Number(premiumPlan.price)).toLocaleString()} / month`
                      : 'Free Access'
                    }
                  </p>
                </div>
                <ExternalLink className="h-5 w-5 text-blue-500" />
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2 text-sm text-gray-600">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Waiting for confirmation...</span>
            </div>

            <div className="flex justify-end space-x-2 pt-2">
              <Button
                variant="outline"
                onClick={handleClosePaymentDialog}
                disabled={paymentStatus === 'processing'}
                className="text-sm"
              >
                Cancel
              </Button>
              {paymentStatus === 'error' && (
                <Button onClick={handleRetryPayment} className="text-sm">
                  Try Again
                </Button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
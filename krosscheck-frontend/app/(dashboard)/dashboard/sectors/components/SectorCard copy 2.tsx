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
  Edit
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
    if (subscribed) return 'Subscribed';
    if (paymentStatus === 'processing') return 'Processing...';
    if (paymentStatus === 'redirecting') return 'Redirecting...';
    if (sector.isPremium && premiumPlan) return `₦${(Number(premiumPlan.price)).toLocaleString()}`;
    if (!sector.isPremium && freePlan) return 'Free';
    return 'Subscribe';
  };

  const getBgColor = () => {
    if (subscribed) return 'bg-green-50 hover:bg-green-100';
    if (sector.isPremium) return 'bg-purple-50 hover:bg-purple-100';
    return 'bg-orange-50 hover:bg-orange-100';
  };

  const getIconBg = () => {
    if (subscribed) return 'bg-green-500';
    if (sector.isPremium) return 'bg-purple-500';
    return 'bg-orange-500';
  };

  if (checkingSubscription) {
    return (
      <Card className="animate-pulse">
        <div className="flex items-center gap-4 p-4">
          <div className="w-16 h-16 bg-gray-200 rounded-xl flex-shrink-0"></div>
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
        className={`relative overflow-hidden transition-all duration-300 cursor-pointer group border ${getBgColor()} ${
          paymentStatus === 'processing' ? 'opacity-80' : ''
        }`}
      >
        {/* Processing Overlay */}
        {paymentStatus === 'processing' && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-20">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-900">Processing Payment...</p>
            </div>
          </div>
        )}

        <div className="flex items-center gap-4 p-4">
          {/* Icon/Image */}
          <div className={`w-14 h-14 md:w-16 md:h-16 rounded-xl ${getIconBg()} flex items-center justify-center flex-shrink-0 relative`}>
            {sector.imageUrl ? (
              <img
                src={sector.imageUrl}
                alt={sector.name}
                className="w-full h-full object-cover rounded-xl"
              />
            ) : (
              <Building2 className="w-7 h-7 md:w-8 md:h-8 text-white" />
            )}
            
            {/* Subscribed Badge */}
            {subscribed && (
              <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-1">
                <CheckCircle2 className="w-3 h-3 text-white" />
              </div>
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-2 mb-1">
              <h3 className="font-semibold text-gray-900 text-base md:text-lg truncate group-hover:text-blue-600 transition-colors">
                {sector.name}
              </h3>
              
              {/* Actions Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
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

            <p className="text-xs md:text-sm text-gray-600 line-clamp-2 mb-2 leading-relaxed">
              {sector.description || 'Practice using the exam settings and tools'}
            </p>

            {/* Stats and Badges */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Users className="w-3 h-3" />
                  {sector.subscriberCount || 0}
                </span>
                <span className="flex items-center gap-1">
                  <FileText className="w-3 h-3" />
                  {sector.examCount || 0}
                </span>
              </div>

              {/* Badges */}
              <div className="flex items-center gap-2">
                {sector.isPremium && (
                  <Badge variant="secondary" className="bg-amber-100 text-amber-800 text-xs px-2 py-0">
                    <Star className="w-2.5 h-2.5 mr-1 fill-amber-400" />
                    Premium
                  </Badge>
                )}
                {sector.isRestricted && (
                  <Badge variant="secondary" className="bg-red-100 text-red-800 text-xs px-2 py-0">
                    <Lock className="w-2.5 h-2.5 mr-1" />
                    Restricted
                  </Badge>
                )}
              </div>
            </div>
          </div>

          
        </div>
        {/* Subscribe Button */}
          <div className="flex-shrink-0">
            <Button
              onClick={handleSubscription}
              disabled={loading || paymentStatus === 'processing' || (!freePlan && !premiumPlan)}
              size="sm"
              variant={subscribed ? "outline" : "default"}
              className={`transition-all duration-200 ${
                subscribed
                  ? 'border-green-500 text-green-700 hover:bg-green-50'
                  : sector.isPremium
                  ? 'bg-purple-600 hover:bg-purple-700 text-white'
                  : 'bg-orange-500 hover:bg-orange-600 text-white'
              } ${(loading || paymentStatus === 'processing') ? 'opacity-50 cursor-not-allowed' : ''}`}
            >
              {loading || paymentStatus === 'processing' ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : subscribed ? (
                <CheckCircle2 className="h-3 w-3" />
              ) : (
                <CreditCard className="h-3 w-3" />
              )}
              <span className="ml-1.5 text-xs md:text-sm font-medium">
                {getSubscriptionButtonText()}
              </span>
            </Button>
          </div>

        {/* Payment Status Message */}
        {paymentMessage && (
          <div className={`px-4 pb-3 text-xs ${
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
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Complete Your Payment
            </DialogTitle>
            <DialogDescription>
              Please complete the payment in the popup window.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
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

            <div className="flex justify-end space-x-2">
              <Button
                variant="outline"
                onClick={handleClosePaymentDialog}
                disabled={paymentStatus === 'processing'}
              >
                Cancel
              </Button>
              {paymentStatus === 'error' && (
                <Button onClick={handleRetryPayment}>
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
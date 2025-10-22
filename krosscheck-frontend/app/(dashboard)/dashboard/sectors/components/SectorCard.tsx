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
        'user',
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

      // await subscriptionService.subscribeToSector(
      //   sectorId,
      //   planToUse.id,
      //   'user', // <-- MUST be 'user' or 'org'
      //   {
      //     onPaymentRedirect: (url, reference) => {
      //       console.log('Redirecting to payment:', url);
      //     },
      //     onPaymentSuccess: (result) => {
      //       console.log('Payment successful:', result);
      //       setAccessCheck(prev => prev ? { ...prev, hasAccess: true } : {
      //         hasAccess: true,
      //         reason: 'Subscription activated',
      //         requiresSubscription: false
      //       });
      //       alert('Successfully subscribed to this sector!');
      //       fetchSectorData();
      //     },
      //     onPaymentError: (error) => {
      //       console.error('Payment failed:', error);
      //       alert(`Payment failed: ${error}`);
      //     }
      //   }
      // );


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
    if (paymentStatus === 'processing') return '...';
    if (paymentStatus === 'redirecting') return '...';
    if (sector.isPremium && premiumPlan) return `₦${(Number(premiumPlan.price)).toLocaleString()}`;
    if (!sector.isPremium && freePlan) return 'Free';
    return 'Get';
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
      <Card className="animate-pulse bg-gradient-to-br from-gray-50 to-gray-100 border-0 shadow-sm min-h-[140px]">
        <div className="flex items-start gap-3 p-4">
          <div className="w-10 h-10 bg-gray-200 rounded-lg flex-shrink-0"></div>
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-3/4"></div>
            <div className="h-3 bg-gray-200 rounded w-full"></div>
            <div className="h-3 bg-gray-200 rounded w-2/3"></div>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <>
      <Card
        onClick={handleCardClick}
        className={`relative overflow-hidden transition-all duration-200 cursor-pointer group border-0 shadow-sm hover:shadow-md bg-gradient-to-br ${getCardGradient()} ${paymentStatus === 'processing' ? 'opacity-80' : ''
          }`}
      >
        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-5">
          <div className="absolute inset-0 bg-gradient-to-br from-white to-transparent"></div>
          <div className="absolute bottom-0 right-0 w-20 h-20 bg-gradient-to-tl from-current to-transparent rounded-full -mr-10 -mb-10"></div>
        </div>

        {/* Processing Overlay */}
        {paymentStatus === 'processing' && (
          <div className="absolute inset-0 bg-white/90 backdrop-blur-sm flex items-center justify-center z-20 rounded-lg">
            <div className="text-center">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600 mx-auto mb-1" />
              <p className="text-xs font-medium text-gray-900">Processing...</p>
            </div>
          </div>
        )}

        <div className="relative z-10 p-4">
          <div className="flex items-start gap-3 mb-3">
            {/* Icon */}
            <div className={`w-10 h-10 rounded-lg bg-gradient-to-br ${getIconGradient()} flex items-center justify-center flex-shrink-0 shadow-sm relative`}>
              {sector.imageUrl ? (
                <img
                  src={sector.imageUrl}
                  alt={sector.name}
                  className="w-full h-full object-cover rounded-lg"
                />
              ) : (
                <Building2 className="w-5 h-5 text-white" />
              )}

              {/* Subscribed Badge */}
              {subscribed && (
                <div className="absolute -top-1 -right-1 bg-green-500 rounded-full p-0.5 shadow-xs">
                  <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                </div>
              )}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-start justify-between gap-2 mb-2">
                <h3 className="font-semibold text-gray-900 text-sm leading-tight group-hover:text-blue-700 transition-colors line-clamp-2 flex-1">
                  {sector.name}
                </h3>

                {/* Actions Dropdown */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-all duration-200 bg-white/80 hover:bg-white shadow-xs flex-shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical className="h-3.5 w-3.5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-36 text-xs">
                    {onEdit && (
                      <DropdownMenuItem onClick={handleEdit} className="text-xs">
                        <Edit className="h-3.5 w-3.5 mr-2" />
                        Edit
                      </DropdownMenuItem>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={handleDelete} className="text-red-600 text-xs">
                      <Trash2 className="h-3.5 w-3.5 mr-2" />
                      Delete
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Description */}
              <p className="text-xs text-gray-600 leading-relaxed line-clamp-2 mb-3">
                {sector.description || 'Practice using exam settings and tools with comprehensive study materials.'}
              </p>
            </div>
          </div>

          {/* Footer - Stats and Action */}
          <div className="flex items-center justify-between gap-2">
            {/* Stats */}
            <div className="flex items-center gap-3 text-xs text-gray-500">
              {/* <span className="flex items-center gap-1 bg-white/50 px-1.5 py-0.5 rounded text-xs">
                <Users className="w-3 h-3" />
                {sector.subscriberCount || 0}
              </span> */}
              <span className="flex items-center gap-1 bg-white/50 px-1.5 py-0.5 rounded text-xs">
                <FileText className="w-3 h-3" />
                {sector.examCount || 0}
              </span>
            </div>

            {/* Badges and Button */}
            <div className="flex items-center gap-1.5">
              {/* Badges */}
              <div className="flex items-center gap-1">
                {sector.isPremium && (
                  <Badge className="bg-gradient-to-r from-amber-500 to-orange-500 text-white border-0 text-[10px] px-1.5 py-0.5 shadow-xs">
                    <Star className="w-2.5 h-2.5 mr-0.5 fill-white" />
                    Pro
                  </Badge>
                )}
                {sector.isRestricted && (
                  <Badge variant="secondary" className="bg-red-100 text-red-700 border-red-200 text-[10px] px-1.5 py-0.5">
                    <Lock className="w-2.5 h-2.5 mr-0.5" />
                    Locked
                  </Badge>
                )}
              </div>

              {/* Action Button */}
              <Button
                onClick={handleSubscription}
                disabled={loading || paymentStatus === 'processing' || (!freePlan && !premiumPlan)}
                size="sm"
                className={`${getButtonStyle()} transition-all duration-200 shadow-xs hover:shadow-sm font-medium px-2.5 py-1 h-7 text-xs min-w-[60px] ${(loading || paymentStatus === 'processing') ? 'opacity-50 cursor-not-allowed' : ''
                  }`}
              >
                {loading || paymentStatus === 'processing' ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : subscribed ? (
                  <ArrowRight className="h-3 w-3" />
                ) : (
                  <CreditCard className="h-3 w-3" />
                )}
                <span className="ml-1">{getSubscriptionButtonText()}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* Payment Status Message */}
        {paymentMessage && (
          <div className={`px-4 pb-3 text-[10px] ${paymentStatus === 'success' ? 'text-green-700' :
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
            <DialogTitle className="flex items-center gap-2 text-base">
              <CreditCard className="h-4 w-4" />
              Complete Payment
            </DialogTitle>
            <DialogDescription className="text-xs">
              Please complete the payment in the popup window.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-blue-900 text-sm">{sector.name}</p>
                  <p className="text-xs text-blue-700">
                    {sector.isPremium && premiumPlan
                      ? `₦${(Number(premiumPlan.price)).toLocaleString()} / month`
                      : 'Free Access'
                    }
                  </p>
                </div>
                <ExternalLink className="h-4 w-4 text-blue-500" />
              </div>
            </div>

            <div className="flex items-center justify-center space-x-2 text-xs text-gray-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Waiting for confirmation...</span>
            </div>

            <div className="flex justify-end space-x-2 pt-1">
              <Button
                variant="outline"
                onClick={handleClosePaymentDialog}
                disabled={paymentStatus === 'processing'}
                className="text-xs h-8"
              >
                Cancel
              </Button>
              {paymentStatus === 'error' && (
                <Button onClick={handleRetryPayment} className="text-xs h-8">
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
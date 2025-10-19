'use client';

import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  Calendar,
  Star,
  MoreVertical,
  Trash2,
  Edit,
  Lock,
  CheckCircle2,
  ArrowUpRight,
  FileText,
  CreditCard,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { Sector, SectorType } from '@/types/sector';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useRouter } from 'next/navigation';
import {
  subscriptionService,
  Plan
} from '@/lib/services/subscriptions';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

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

  // Load plans and check subscription status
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
        // TODO: Implement unsubscribe when you add the endpoint
        alert('Unsubscribe feature coming soon!');
        return;
      }

      console.log('🚀 Starting subscription process...');
      console.log('📊 Sector details:', {
        id: sector.id,
        name: sector.name,
        isPremium: sector.isPremium,
        isRestricted: sector.isRestricted
      });

      // Determine which plan to use
      let planToUse: Plan | null = null;

      if (sector.isPremium) {
        planToUse = await subscriptionService.getPremiumPlan();
        console.log('💰 Using premium plan:', planToUse);
        if (!planToUse) {
          planToUse = await subscriptionService.getAnyActivePlan();
          console.log('🔄 Fallback to any active plan:', planToUse);
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      } else {
        planToUse = await subscriptionService.getFreePlan();
        console.log('🆓 Using free plan:', planToUse);
        if (!planToUse) {
          planToUse = await subscriptionService.getAnyActivePlan();
          console.log('🔄 Fallback to any active plan:', planToUse);
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      }

      console.log('📝 Final plan selected:', planToUse);

      

      // In your handleSubscription function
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
      console.error('❌ Subscription action failed:', error);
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

    // Close payment window if still open
    if (paymentWindow && !paymentWindow.closed) {
      paymentWindow.close();
    }

    // Cancel payment flow in service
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

  const formatDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const getSubscriptionButtonText = () => {
    if (subscribed) return 'Subscribed';
    if (paymentStatus === 'processing') return 'Processing...';
    if (paymentStatus === 'redirecting') return 'Redirecting...';
    if (sector.isPremium && premiumPlan) return `Subscribe - ₦${(Number(premiumPlan.price)).toLocaleString()}`;
    if (!sector.isPremium && freePlan) return 'Get Free Access';
    return 'Subscribe';
  };

  const getTypeColor = (type: SectorType) => {
    const colors = {
      [SectorType.GENERAL]: 'bg-blue-100 text-blue-800 border-blue-200',
      [SectorType.ORGANIZATION]: 'bg-green-100 text-green-800 border-green-200',
      [SectorType.PREMIUM]: 'bg-purple-100 text-purple-800 border-purple-200',
      'default': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[type] || colors.default;
  };

  const getPaymentStatusIcon = () => {
    switch (paymentStatus) {
      case 'processing':
      case 'redirecting':
        return <Loader2 className="h-4 w-4 animate-spin" />;
      case 'success':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'error':
        return <Lock className="h-4 w-4 text-red-600" />;
      default:
        return <CreditCard className="h-4 w-4" />;
    }
  };

  if (checkingSubscription) {
    return (
      <Card className="animate-pulse">
        <CardHeader className="pb-3">
          <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="h-4 bg-gray-200 rounded w-full mb-2"></div>
          <div className="h-4 bg-gray-200 rounded w-2/3"></div>
        </CardContent>
        <CardFooter>
          <div className="h-9 bg-gray-200 rounded w-full"></div>
        </CardFooter>
      </Card>
    );
  }

  return (
    <>
      <Card
        onClick={handleCardClick}
        className={`relative overflow-hidden transition-all duration-300 hover:shadow-lg border-l-4 cursor-pointer group ${subscribed
            ? 'border-l-green-500 bg-green-50/50 hover:bg-green-50'
            : 'border-l-gray-200 hover:border-l-blue-500 hover:bg-gray-50'
          } ${paymentStatus === 'processing' ? 'opacity-80' : ''}`}
      >
        {/* Payment Status Overlay */}
        {paymentStatus === 'processing' && (
          <div className="absolute inset-0 bg-blue-50/80 backdrop-blur-sm flex items-center justify-center rounded-lg z-20">
            <div className="text-center p-4">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-blue-900">Processing Payment...</p>
              <p className="text-xs text-blue-700">Please don't close this page</p>
            </div>
          </div>
        )}

        {/* Subscription Status Badge */}
        {subscribed && (
          <div className="absolute top-3 right-3 z-10">
            <Badge variant="default" className="bg-green-500 hover:bg-green-600 text-white text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Subscribed
            </Badge>
          </div>
        )}

        {/* View Link Indicator */}
        <div className="absolute top-3 left-3 z-10 opacity-0 group-hover:opacity-100 transition-opacity">
          <Badge variant="outline" className="bg-white/90 backdrop-blur-sm text-xs">
            <ArrowUpRight className="h-3 w-3 mr-1" />
            View
          </Badge>
        </div>

        <CardHeader className="pb-3 pt-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className={`rounded-lg ${subscribed ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
                }`}>
                {sector.imageUrl ? (
                  <img
                    src={sector.imageUrl}
                    alt={sector.name}
                    className="h-10 w-10 object-cover rounded"
                  />
                ) : (
                  <Building2 className="p-2 rounded h-10 w-10" />
                )}
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate text-lg group-hover:text-blue-600 transition-colors">
                  {sector.name}
                </h3>
                <p className="text-sm text-gray-500 font-mono mt-1">{sector.code}</p>
              </div>
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={(e) => e.stopPropagation()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="w-48"
                onCloseAutoFocus={(e) => e.preventDefault()}
              >
                {onEdit && (
                  <DropdownMenuItem onClick={handleEdit}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Sector
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleDelete}
                  className="text-red-600 focus:text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Sector
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>

        <CardContent className="pb-4">
          {/* Description */}
          <p className="text-gray-600 text-sm line-clamp-2 mb-4 leading-relaxed">
            {sector.description || 'No description provided'}
          </p>

          {/* Type Badge */}
          <div className="flex flex-wrap gap-2 mb-4">
            <Badge variant="outline" className={`text-xs font-medium ${getTypeColor(sector.type)}`}>
              {sector.type}
            </Badge>
            {sector.isPremium && (
              <Badge variant="secondary" className="bg-amber-100 text-amber-800 border-amber-200 text-xs">
                <Star className="h-3 w-3 mr-1 fill-amber-400" />
                Premium
              </Badge>
            )}
            {sector.isRestricted && (
              <Badge variant="secondary" className="bg-red-100 text-red-800 border-red-200 text-xs">
                <Lock className="h-3 w-3 mr-1" />
                Restricted
              </Badge>
            )}
          </div>

          {/* Pricing Info */}
          {!subscribed && (
            <div className="mb-3">
              {sector.isPremium && premiumPlan ? (
                <p className="text-sm font-semibold text-amber-600">
                  ₦{(Number(premiumPlan.price)).toLocaleString()} / month
                </p>
              ) : freePlan ? (
                <p className="text-sm font-semibold text-green-600">Free Access</p>
              ) : null}
            </div>
          )}

          {/* Stats */}
          <div className="flex items-center justify-between text-xs text-gray-500">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-1">
                <Users className="h-3 w-3" />
                <span>{sector.subscriberCount || 0} subscribers</span>
              </div>
              <div className="flex items-center space-x-1">
                <FileText className="h-3 w-3" />
                <span>{sector.examCount || 0} exams</span>
              </div>
            </div>

            {sector.createdAt && (
              <div className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span>{formatDate(sector.createdAt)}</span>
              </div>
            )}
          </div>
        </CardContent>

        <CardFooter className="pt-0">
          <Button
            onClick={handleSubscription}
            disabled={loading || paymentStatus === 'processing' || (!freePlan && !premiumPlan)}
            variant={subscribed ? "outline" : "default"}
            className={`w-full transition-all duration-200 ${subscribed
                ? 'border-green-200 text-green-700 hover:bg-green-100 hover:text-green-800'
                : sector.isPremium
                  ? 'bg-amber-600 hover:bg-amber-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              } ${(loading || paymentStatus === 'processing') ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {getPaymentStatusIcon()}
            <span className="ml-2">{getSubscriptionButtonText()}</span>
          </Button>
        </CardFooter>

        {/* Payment Status Message */}
        {paymentMessage && (
          <div className={`absolute bottom-2 left-2 right-2 text-xs p-2 rounded ${paymentStatus === 'success' ? 'bg-green-100 text-green-700' :
              paymentStatus === 'error' ? 'bg-red-100 text-red-700' :
                'bg-blue-100 text-blue-700'
            }`}>
            {paymentMessage}
          </div>
        )}
      </Card>

      {/* Payment Processing Dialog */}
      <Dialog open={showPaymentDialog} onOpenChange={handleClosePaymentDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CreditCard className="h-5 w-5" />
              Complete Your Payment
            </DialogTitle>
            <DialogDescription>
              Please complete the payment in the popup window. Don't close this page until the payment is complete.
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
              <span>Waiting for payment confirmation...</span>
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
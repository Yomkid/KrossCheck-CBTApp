'use client';

import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Users, 
  Calendar, 
  Star, 
  MoreVertical, 
  Bell,
  BellOff,
  Trash2,
  Edit,
  Lock,
  CheckCircle2,
  ArrowUpRight,
  FileText,
  CreditCard,
  Loader2
} from 'lucide-react';
import { Sector } from '@/types/sector';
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
import Link from 'next/link';
import { 
  subscribeToSector, 
  checkSubscription, 
  getFreePlan, 
  getPremiumPlan, 
  verifyPayment,
  Plan, 
  getAnyActivePlan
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
  const [paymentProcessing, setPaymentProcessing] = useState(false);
  const [freePlan, setFreePlan] = useState<Plan | null>(null);
  const [premiumPlan, setPremiumPlan] = useState<Plan | null>(null);

  // Load plans and check subscription status
  useEffect(() => {
    initializeData();
  }, [sector.id]);

  // Handle payment verification when returning from Paystack
  useEffect(() => {
    const handlePaymentReturn = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const reference = urlParams.get('reference');
      const trxref = urlParams.get('trxref');
      
      const paymentRef = reference || trxref;
      if (paymentRef) {
        setPaymentProcessing(true);
        try {
          await verifyPayment(paymentRef as string);
          setSubscribed(true);
          onSubscriptionChange?.();
          // Clean URL
          window.history.replaceState({}, '', window.location.pathname);
        } catch (error) {
          console.error('Payment verification failed:', error);
        } finally {
          setPaymentProcessing(false);
        }
      }
    };

    handlePaymentReturn();
  }, [onSubscriptionChange]);

  const initializeData = async () => {
    try {
      const [free, premium, isSubscribed] = await Promise.all([
        getFreePlan(),
        getPremiumPlan(),
        checkSubscription(sector.id)
      ]);
      
      setFreePlan(free);
      setPremiumPlan(premium);
      setSubscribed(isSubscribed);
    } catch (error) {
      console.error('Failed to initialize data:', error);
    } finally {
      setCheckingSubscription(false);
    }
  };

  const handleSubscription = async (e: React.MouseEvent) => {
  e.preventDefault();
  e.stopPropagation();
  
  if (loading || paymentProcessing) return;
  
  setLoading(true);
  try {
    if (subscribed) {
      // TODO: Implement unsubscribe when you add the endpoint
      alert('Unsubscribe feature coming soon!');
    } else {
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
        planToUse = await getPremiumPlan();
        console.log('💰 Using premium plan:', planToUse);
        if (!planToUse) {
          // Try fallback to any active plan
          planToUse = await getAnyActivePlan();
          console.log('🔄 Fallback to any active plan:', planToUse);
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      } else {
        planToUse = await getFreePlan();
        console.log('🆓 Using free plan:', planToUse);
        if (!planToUse) {
          // Try fallback to any active plan
          planToUse = await getAnyActivePlan();
          console.log('🔄 Fallback to any active plan:', planToUse);
          if (!planToUse) {
            throw new Error('No subscription plans available. Please contact support.');
          }
        }
      }

      console.log('📝 Final plan selected:', planToUse);
      const subscriptionResponse = await subscribeToSector(sector.id, planToUse.id);
      
      // Check if payment is required
      const planPrice = Number(planToUse.price);
      if (planPrice === 0) {
        console.log('✅ Free subscription activated successfully');
        setSubscribed(true);
        onSubscriptionChange?.();
        // Show success message
        alert('Successfully subscribed to this sector!');
      } else if (subscriptionResponse.payment?.authorization_url) {
        // Redirect to payment for paid plans
        console.log('💰 Redirecting to payment gateway...');
        setPaymentProcessing(true);
        window.location.href = subscriptionResponse.payment.authorization_url;
      } else {
        throw new Error('Payment initialization failed. Please try again.');
      }
    }
  } catch (error) {
    console.error('❌ Subscription action failed:', error);
    alert(
      typeof error === 'object' && error !== null && 'message' in error
        ? (error as { message?: string }).message || 'Subscription failed. Please try again.'
        : 'Subscription failed. Please try again.'
    );
  } finally {
    setLoading(false);
  }
};

  const handleDelete = (event: Event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
    onDelete(sector.id);
  };

  const handleEdit = (event: Event) => {
    event.preventDefault?.();
    event.stopPropagation?.();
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

  const getTypeColor = (type: string) => {
    const colors = {
      'Technology': 'bg-blue-100 text-blue-800 border-blue-200',
      'Finance': 'bg-green-100 text-green-800 border-green-200',
      'Healthcare': 'bg-red-100 text-red-800 border-red-200',
      'Education': 'bg-purple-100 text-purple-800 border-purple-200',
      'Manufacturing': 'bg-orange-100 text-orange-800 border-orange-200',
      'default': 'bg-gray-100 text-gray-800 border-gray-200'
    };
    return colors[type as keyof typeof colors] || colors.default;
  };

  const getSubscriptionButtonText = () => {
    if (subscribed) return 'Subscribed';
    if (sector.isPremium && premiumPlan) return `Subscribe - ₦${(Number(premiumPlan.price) / 100).toLocaleString()}`;
    if (!sector.isPremium && freePlan) return 'Get Free Access';
    return 'Subscribe';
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
    <Link href={`/dashboard/sectors/${sector.id}`} className="block group/card">
      <Card className={`relative overflow-hidden transition-all duration-300 hover:shadow-lg border-l-4 cursor-pointer ${
        subscribed 
          ? 'border-l-green-500 bg-green-50/50 hover:bg-green-50' 
          : 'border-l-gray-200 hover:border-l-blue-500 hover:bg-gray-50'
      }`}>
        {/* Subscription Status Badge */}
        {subscribed && (
          <div className="absolute top-3 right-3 z-10">
            <Badge variant="default" className="bg-green-500 hover:bg-green-600 text-white text-xs">
              <CheckCircle2 className="h-3 w-3 mr-1" />
              Subscribed
            </Badge>
          </div>
        )}

        {/* Payment Processing Indicator */}
        {paymentProcessing && (
          <div className="absolute inset-0 bg-blue-50/80 backdrop-blur-sm flex items-center justify-center rounded-lg z-20">
            <div className="text-center p-4">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-2" />
              <p className="text-sm font-medium text-blue-900">Processing Payment...</p>
              <p className="text-xs text-blue-700">Please wait</p>
            </div>
          </div>
        )}

        {/* View Link Indicator */}
        <div className="absolute top-3 left-3 z-10 opacity-0 group-hover/card:opacity-100 transition-opacity">
          <Badge variant="outline" className="bg-white/90 backdrop-blur-sm text-xs">
            <ArrowUpRight className="h-3 w-3 mr-1" />
            View
          </Badge>
        </div>

        <CardHeader className="pb-3 pt-6">
          <div className="flex items-start justify-between">
            <div className="flex items-center space-x-3">
              <div className={`p-2 rounded-lg ${
                subscribed ? 'bg-green-100 text-green-600' : 'bg-blue-100 text-blue-600'
              }`}>
                <Building2 className="h-5 w-5" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate text-lg group-hover/card:text-blue-600 transition-colors">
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
                  className="h-8 w-8 opacity-0 group-hover/card:opacity-100 transition-opacity"
                  onClick={(e) => e.preventDefault()}
                >
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                {onEdit && (
                  <DropdownMenuItem onSelect={handleEdit}>
                    <Edit className="h-4 w-4 mr-2" />
                    Edit Sector
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem 
                  onSelect={handleDelete}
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
                  ₦{(Number(premiumPlan.price) / 100).toLocaleString()} / month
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
            disabled={loading || paymentProcessing || (!freePlan && !premiumPlan)}
            variant={subscribed ? "outline" : "default"}
            className={`w-full transition-all duration-200 ${
              subscribed 
                ? 'border-green-200 text-green-700 hover:bg-green-100 hover:text-green-800' 
                : sector.isPremium 
                  ? 'bg-amber-600 hover:bg-amber-700' 
                  : 'bg-blue-600 hover:bg-blue-700'
            } ${(loading || paymentProcessing) ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {paymentProcessing ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Redirecting...</span>
              </div>
            ) : loading ? (
              <div className="flex items-center space-x-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Processing...</span>
              </div>
            ) : subscribed ? (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                Subscribed
              </>
            ) : (
              <>
                <CreditCard className="h-4 w-4 mr-2" />
                {getSubscriptionButtonText()}
              </>
            )}
          </Button>
        </CardFooter>

        {/* Restricted Access Overlay */}
        {sector.isRestricted && !subscribed && (
          <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center rounded-lg opacity-0 group-hover/card:opacity-100 transition-opacity cursor-not-allowed">
            <div className="text-center p-4">
              <Lock className="h-8 w-8 text-amber-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-gray-900 mb-1">Restricted Access</p>
              <p className="text-xs text-gray-600">Subscribe to access this sector</p>
            </div>
          </div>
        )}
      </Card>
    </Link>
  );
};
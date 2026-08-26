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
    e.stopPropagation(); // card itself is clickable, don't let this bubble up
    if (loading) return;
    setLoading(true);
    try {
      if (subscribed) {
        router.push(`/dashboard/sectors/${sector.id}`);
        return;
      }
      const plan = sector.isPremium ? premiumPlan : freePlan;
      if (!plan) throw new Error('Plan not available');
      await subscriptionService.subscribeToSector(sector.id, plan.id, 'user', {
        onFreeActivation: () => {
          setSubscribed(true);
          onSubscriptionChange?.();
        },
        onPaymentError: (msg) => {
          setPaymentStatus('error');
          setPaymentMessage(msg);
        },
      });
      // paid case: browser navigates away here via window.location.assign in the service
    } catch (err) {
      setPaymentStatus('error');
      setPaymentMessage(err instanceof Error ? err.message : 'Failed to subscribe');
    } finally {
      setLoading(false);
    }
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
    if (subscribed) return 'from-green-100 to-white-600';
    if (sector.isPremium) return 'from-white-400 to-white-600';
    return 'from-white-500 to-white-600';
  };

  const getButtonStyle = () => {
    if (subscribed) return 'bg-gradient-to-r from-green-500 to-emerald-600 hover:from-green-600 hover:to-emerald-700 text-white';
    if (sector.isPremium) return 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-lue-700 text-white';
    return 'bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white';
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

     
    </>
  );
};
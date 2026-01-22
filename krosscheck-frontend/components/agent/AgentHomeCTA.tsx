// components/agent/AgentHomeCTA.tsx (FIXED)
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAgent } from '@/hooks/use-agent';
import { DollarSign, TrendingUp, Users, ArrowRight, X, CheckCircle2, Clock, AlertCircle, Ban } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function AgentHomeCTA() {
  const {
    isAgent,
    isApproved,
    isPending,
    isRejected,
    isSuspended,
    isInactive,
    canApplyAsAgent,
    canReapply,
    isLoading,
  } = useAgent();

  const agent = useAgent();

  // TEMPORARY DEBUG
  console.log('🐛 [HOME CTA] State:', {
    isLoading: agent.isLoading,
    isAgent: agent.isAgent,
    isPending: agent.isPending,
    canApplyAsAgent: agent.canApplyAsAgent,
  });

  
  const [isVisible, setIsVisible] = useState(true);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Don't show if loading
  if (isLoading) {
    return null;
  }

  // Don't show if user is an approved agent with active status
  if (isApproved && !isInactive) {
    return null;
  }

  // Don't show if user can't apply and isn't in a pending/rejected/suspended state
  if (!canApplyAsAgent && !isPending && !isRejected && !isSuspended && !isInactive) {
    return null;
  }

  // Hide if user dismissed the card
  if (!isVisible) {
    return null;
  }

  // Different states based on application status
  const getCardContent = () => {
    // Suspended account
    if (isSuspended) {
      return {
        title: 'Account Suspended',
        description: 'Your agent account has been suspended. Please contact support for assistance.',
        icon: <Ban className="h-5 w-5 text-red-600" />,
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-800',
        ctaText: 'Contact Support',
        ctaLink: '/dashboard/support',
        ctaColor: 'bg-red-600 hover:bg-red-700',
      };
    }

    // Inactive membership
    if (isInactive) {
      return {
        title: 'Account Inactive',
        description: 'Your agent membership is currently inactive. Please contact support.',
        icon: <AlertCircle className="h-5 w-5 text-yellow-600" />,
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        textColor: 'text-yellow-800',
        ctaText: 'Contact Support',
        ctaLink: '/dashboard/support',
        ctaColor: 'bg-yellow-600 hover:bg-yellow-700',
      };
    }

    // Application pending review
    if (isPending) {
      return {
        title: 'Application Under Review',
        description: 'Your agent application is being reviewed. We\'ll notify you once approved.',
        icon: <Clock className="h-5 w-5 text-yellow-600" />,
        bgColor: 'bg-yellow-50',
        borderColor: 'border-yellow-200',
        textColor: 'text-yellow-800',
        ctaText: 'View Status',
        ctaLink: '/dashboard/agent',
        ctaColor: 'bg-gray-800 hover:bg-gray-900',
      };
    }

    // Application rejected - can reapply
    if (isRejected && canReapply) {
      return {
        title: 'Ready to Reapply?',
        description: 'You can now submit a new agent application. Address previous feedback for best results.',
        icon: <AlertCircle className="h-5 w-5 text-blue-600" />,
        bgColor: 'bg-blue-50',
        borderColor: 'border-blue-200',
        textColor: 'text-blue-800',
        ctaText: 'Reapply Now',
        ctaLink: '/dashboard/agent/apply',
        ctaColor: 'bg-blue-600 hover:bg-blue-700',
      };
    }

    // Application rejected - waiting period
    if (isRejected && !canReapply) {
      return {
        title: 'Application Rejected',
        description: 'Your application was not approved. You can reapply after the waiting period.',
        icon: <AlertCircle className="h-5 w-5 text-red-600" />,
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-800',
        ctaText: 'View Details',
        ctaLink: '/dashboard/agent',
        ctaColor: 'bg-gray-800 hover:bg-gray-900',
      };
    }

    // Default: Can apply to become an agent
    if (canApplyAsAgent) {
      return {
        title: 'Become an Agent & Earn',
        description: 'Earn up to 33% commission on every sale. Join our exclusive agent program.',
        icon: <DollarSign className="h-5 w-5 text-green-600" />,
        bgColor: 'bg-gradient-to-r from-green-50 to-emerald-50',
        borderColor: 'border-green-200',
        textColor: 'text-green-800',
        ctaText: 'Apply Now',
        ctaLink: '/dashboard/agent/apply',
        ctaColor: 'bg-green-600 hover:bg-green-700',
      };
    }

    // Fallback - shouldn't reach here
    return null;
  };

  const content = getCardContent();

  // If no content to show, don't render
  if (!content) {
    return null;
  }

  return (
    <Card className={cn(
      "w-full mb-4 border overflow-hidden relative",
      content.borderColor,
      isMobile ? 'shadow-sm' : 'shadow-md'
    )}>
      <CardContent className={cn("p-4", content.bgColor)}>
        {/* Dismiss button */}
        <button
          onClick={() => setIsVisible(false)}
          className="absolute top-2 right-2 p-1 rounded-full hover:bg-white/50 transition-colors"
          aria-label="Dismiss"
        >
          <X className="h-4 w-4 text-gray-500" />
        </button>

        <div className="flex items-start gap-3">
          {/* Icon */}
          <div className={cn(
            "p-2 rounded-lg bg-white border flex-shrink-0",
            content.borderColor
          )}>
            {content.icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className={cn("font-bold text-sm sm:text-base mb-1", content.textColor)}>
              {content.title}
            </h3>
            <p className="text-xs sm:text-sm text-gray-600 mb-3 leading-relaxed">
              {content.description}
            </p>

            {/* Stats/Features - only show for new applicants */}
            {canApplyAsAgent && !isAgent && (
              <div className="flex items-center gap-3 mb-3 overflow-x-auto hide-scrollbar">
                <div className="flex items-center gap-1 bg-white/70 px-2 py-1 rounded-lg border border-green-200 flex-shrink-0">
                  <DollarSign className="h-3 w-3 text-green-600" />
                  <span className="text-xs font-semibold text-green-700">Up to 33%</span>
                </div>
                <div className="flex items-center gap-1 bg-white/70 px-2 py-1 rounded-lg border border-blue-200 flex-shrink-0">
                  <TrendingUp className="h-3 w-3 text-blue-600" />
                  <span className="text-xs font-semibold text-blue-700">Real-time Analytics</span>
                </div>
                <div className="flex items-center gap-1 bg-white/70 px-2 py-1 rounded-lg border border-purple-200 flex-shrink-0">
                  <Users className="h-3 w-3 text-purple-600" />
                  <span className="text-xs font-semibold text-purple-700">Dedicated Support</span>
                </div>
              </div>
            )}

            {/* CTA Button */}
            <Link href={content.ctaLink} className="block">
              <Button
                className={cn(
                  "w-full sm:w-auto text-sm font-semibold text-white shadow-sm",
                  content.ctaColor
                )}
                size={isMobile ? "sm" : "default"}
              >
                <span className="truncate">{content.ctaText}</span>
                <ArrowRight className="ml-2 h-4 w-4 flex-shrink-0" />
              </Button>
            </Link>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

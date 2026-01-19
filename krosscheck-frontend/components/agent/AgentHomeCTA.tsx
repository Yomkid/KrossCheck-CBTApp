// components/agent/AgentHomeCTA.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAgent } from '@/hooks/use-agent';
import { DollarSign, TrendingUp, Users, ArrowRight, X, CheckCircle2, Clock, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

export function AgentHomeCTA() {
  const { isAgent, isApproved, isPending, isRejected, isLoading } = useAgent();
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

  // Don't show if user is already an approved agent
  if (isLoading || isAgent) {
    return null;
  }

  // Hide if user dismissed the card
  if (!isVisible) {
    return null;
  }

  // Different states based on application status
  const getCardContent = () => {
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
      };
    }

    if (isRejected) {
      return {
        title: 'Become an Agent',
        description: 'Join our agent program and earn competitive commissions. Try applying again!',
        icon: <AlertCircle className="h-5 w-5 text-red-600" />,
        bgColor: 'bg-red-50',
        borderColor: 'border-red-200',
        textColor: 'text-red-800',
        ctaText: 'Reapply Now',
        ctaLink: '/dashboard/agent/apply',
      };
    }

    // Default: Not an agent yet
    return {
      title: 'Become an Agent & Earn',
      description: 'Earn up to 33% commission on every sale. Join our exclusive agent program.',
      icon: <DollarSign className="h-5 w-5 text-green-600" />,
      bgColor: 'bg-gradient-to-r from-green-50 to-emerald-50',
      borderColor: 'border-green-200',
      textColor: 'text-green-800',
      ctaText: 'Apply Now',
      ctaLink: '/dashboard/agent/apply',
    };
  };

  const content = getCardContent();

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

            {/* Stats/Features for non-agent state */}
            {!isPending && !isRejected && (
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
                  "w-full sm:w-auto text-sm font-semibold",
                  isPending || isRejected
                    ? "bg-gray-800 hover:bg-gray-900 text-white"
                    : "bg-green-600 hover:bg-green-700 text-white shadow-sm"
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

// Add this to your global CSS for the hide-scrollbar class
// .hide-scrollbar {
//   -ms-overflow-style: none;
//   scrollbar-width: none;
// }
// .hide-scrollbar::-webkit-scrollbar {
//   display: none;
// }
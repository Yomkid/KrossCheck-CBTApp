// components/plans/PlanBadge.tsx
'use client';

import { Crown, Shield, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface Props {
  planCode: string;
}

export function PlanBadge({ planCode }: Props) {
  const getPlanIcon = () => {
    switch (planCode) {
      case 'PREMIUM': return <Crown className="h-3 w-3 mr-1" />;
      case 'PRO': return <Shield className="h-3 w-3 mr-1" />;
      case 'FREE': return <Zap className="h-3 w-3 mr-1" />;
      default: return null;
    }
  };

  const getPlanColor = () => {
    switch (planCode) {
      case 'PREMIUM': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'PRO': return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'FREE': return 'bg-green-100 text-green-800 border-green-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <Badge variant="outline" className={`${getPlanColor()} flex items-center`}>
      {getPlanIcon()}
      {planCode}
    </Badge>
  );
}
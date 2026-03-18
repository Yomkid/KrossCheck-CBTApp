// components/admin/PlanAlert.tsx
'use client';

import { useEffect, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { AlertCircle, Crown } from 'lucide-react';
import { planService } from '@/lib/services/plan.service';
import Link from 'next/link';

export function PremiumPlanAlert() {
  const [missingPlans, setMissingPlans] = useState<string[]>([]);

  useEffect(() => {
    checkPlans();
  }, []);

  const checkPlans = async () => {
    try {
      const plans = await planService.getAllPlans();
      const planCodes = plans.map(p => p.code);
      
      const missing = [];
      if (!planCodes.includes('PREMIUM')) missing.push('PREMIUM');
      if (!planCodes.includes('PRO')) missing.push('PRO');
      
      setMissingPlans(missing);
    } catch (error) {
      console.error('Error checking plans:', error);
    }
  };

  if (missingPlans.length === 0) return null;

  return (
    <Alert variant="destructive" className="mb-6">
      <AlertCircle className="h-4 w-4" />
      <AlertTitle>Premium Plans Missing</AlertTitle>
      <AlertDescription>
        <p className="mb-2">
          You are missing required premium plans: {missingPlans.join(' and ')}. 
          Premium sectors require these plans to function.
        </p>
        <Link href="/plans">
          <Button size="sm" variant="outline" className="mt-2">
            <Crown className="h-4 w-4 mr-2" />
            Create Missing Plans
          </Button>
        </Link>
      </AlertDescription>
    </Alert>
  );
}
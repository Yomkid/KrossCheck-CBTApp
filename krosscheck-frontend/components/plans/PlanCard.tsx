// components/plans/PlanCard.tsx
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plan } from '@/types/plans';
import { Check } from 'lucide-react';

interface PlanCardProps {
  plan: Plan;
  onSelect?: (plan: Plan) => void;
  selected?: boolean;
  actionText?: string;
  showFeatures?: boolean;
}

export function PlanCard({ 
  plan, 
  onSelect, 
  selected = false,
  actionText = 'Select Plan',
  showFeatures = true 
}: PlanCardProps) {
  const formatCurrency = (amount: number): string => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const getBillingCycleText = (cycle: string): string => {
    switch (cycle) {
      case 'monthly': return '/month';
      case 'yearly': return '/year';
      case 'weekly': return '/week';
      case 'daily': return '/day';
      default: return '';
    }
  };

  return (
    <Card className={`relative ${selected ? 'ring-2 ring-primary' : ''}`}>
      {plan.isActive === false && (
        <div className="absolute -top-2 left-1/2 transform -translate-x-1/2">
          <Badge variant="secondary">Inactive</Badge>
        </div>
      )}
      
      <CardHeader>
        <CardTitle className="flex justify-between items-start">
          <span>{plan.name}</span>
          <Badge variant="outline" className="capitalize">
            {plan.billingCycle}
          </Badge>
        </CardTitle>
        <CardDescription>
          <code className="text-sm">{plan.code}</code>
        </CardDescription>
        <div className="mt-4">
          <span className="text-3xl font-bold">
            {formatCurrency(Number(plan.price))}
          </span>
          <span className="text-muted-foreground ml-2">
            {getBillingCycleText(plan.billingCycle)}
          </span>
        </div>
      </CardHeader>
      
      <CardContent>
        {plan.description && (
          <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>
        )}
        
        {showFeatures && plan.features && (
          <ul className="space-y-2">
            {Object.entries(plan.features).map(([key, value]) => (
              <li key={key} className="flex items-center text-sm">
                <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                <span>{key.replace(/([A-Z])/g, ' $1').trim()}: {String(value)}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
      
      {onSelect && (
        <CardFooter>
          <Button 
            className="w-full" 
            onClick={() => onSelect(plan)}
            disabled={plan.isActive === false}
          >
            {actionText}
          </Button>
        </CardFooter>
      )}
    </Card>
  );
}
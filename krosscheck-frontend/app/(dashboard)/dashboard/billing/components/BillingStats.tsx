// src/app/dashboard/billing/components/BillingStats.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Calendar, FileText, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { BillingOverview } from '../page';

interface BillingStatsProps {
  overview: BillingOverview | null;
}

export function BillingStats({ overview }: BillingStatsProps) {
  if (!overview) return null;

  const hasActiveSubscription = overview.activeSubscriptions > 0;
  
  // Map backend status to display-friendly text
  const getStatusDisplay = (status?: string) => {
    switch (status) {
      case 'ACTIVE': return 'Active';
      case 'CANCELED': return 'Canceled';
      case 'PAST_DUE': return 'Past Due';
      case 'INCOMPLETE': return 'Incomplete';
      case 'TRIALING': return 'Trialing';
      case 'EXPIRED': return 'Expired';
      case 'SUSPENDED': return 'Suspended';
      case 'PENDING': return 'Pending';
      default: return 'Unknown';
    }
  };

  const getStatusVariant = (status?: string) => {
    switch (status) {
      case 'ACTIVE': return 'default';
      case 'TRIALING': return 'default';
      case 'PAST_DUE': return 'destructive';
      case 'INCOMPLETE': return 'secondary';
      case 'PENDING': return 'secondary';
      case 'CANCELED': return 'secondary';
      case 'EXPIRED': return 'secondary';
      case 'SUSPENDED': return 'secondary';
      default: return 'secondary';
    }
  };

  const stats = [
    {
      title: 'Total Spent',
      value: `₦${(overview.totalSpent).toFixed(2)}`,
      description: 'All-time spending',
      icon: DollarSign,
      color: 'text-green-600'
    },
    {
      title: 'Active Subscriptions',
      value: overview.activeSubscriptions.toString(),
      description: 'Number of active plans',
      icon: CheckCircle2,
      color: hasActiveSubscription ? 'text-green-600' : 'text-gray-400',
      badge: overview.subscriptionStatus && (
        <Badge 
          variant={getStatusVariant(overview.subscriptionStatus)}
          className="ml-2"
        >
          {getStatusDisplay(overview.subscriptionStatus)}
        </Badge>
      )
    },
    {
      title: 'Pending Invoices',
      value: overview.pendingInvoices.toString(),
      description: 'Requires attention',
      icon: FileText,
      color: overview.pendingInvoices > 0 ? 'text-red-600' : 'text-gray-400'
    },
    {
      title: 'Next Billing',
      value: overview.upcomingPayment ? `₦${(overview.upcomingPayment).toFixed(2)}` : 'None',
      description: overview.nextBillingDate 
        ? `Due ${new Date(overview.nextBillingDate).toLocaleDateString()}`
        : 'No upcoming payments',
      icon: Calendar,
      color: 'text-blue-600'
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card key={index}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
              <Icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="flex items-center">
                <div className="text-2xl font-bold">{stat.value}</div>
                {stat.badge}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {stat.description}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
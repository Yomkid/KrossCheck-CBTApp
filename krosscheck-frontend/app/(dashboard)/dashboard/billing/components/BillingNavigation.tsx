// src/app/dashboard/billing/components/BillingNavigation.tsx
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CreditCard, FileText, Calendar, Users, ArrowRight, CheckCircle2 } from 'lucide-react';
import Link from 'next/link';

const navigationItems = [
  {
    title: 'Subscriptions',
    description: 'Manage your current plan and billing cycle',
    href: '/dashboard/billing/subscriptions',
    icon: CheckCircle2,
    color: 'text-green-600',
    bgColor: 'bg-green-50'
  },
  {
    title: 'Invoices',
    description: 'View and download your billing history',
    href: '/dashboard/billing/invoices',
    icon: FileText,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50'
  },
  {
    title: 'Payment Methods',
    description: 'Manage your credit cards and payment options',
    href: '/dashboard/billing/payments',
    icon: CreditCard,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50'
  },
  {
    title: 'Plans',
    description: 'Compare and upgrade your subscription plan',
    href: '/dashboard/billing/plans',
    icon: Users,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50'
  }
];

export function BillingNavigation() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {navigationItems.map((item) => {
        const Icon = item.icon;
        return (
          <Card key={item.title} className="group hover:shadow-lg transition-shadow">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className={`p-2 rounded-lg ${item.bgColor}`}>
                  <Icon className={`h-6 w-6 ${item.color}`} />
                </div>
                <ArrowRight className="h-5 w-5 text-gray-400 group-hover:text-gray-600 transition-colors" />
              </div>
              <CardTitle className="text-xl">{item.title}</CardTitle>
              <CardDescription>{item.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <Button asChild className="w-full">
                <Link href={item.href}>
                  Manage {item.title}
                </Link>
              </Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
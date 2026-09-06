'use client';

import Link from 'next/link';

import {
  usePathname,
} from 'next/navigation';

import {
  BarChart3,
  CreditCard,
  FileText,
  Package,
  Receipt,
  Users,
  WalletCards,
} from 'lucide-react';

const navigation = [
  {
    name: 'Overview',

    href:
      '/dashboard/admin/billing',

    icon:
      BarChart3,
  },

  {
    name: 'Subscribers',

    href:
      '/dashboard/admin/billing/subscribers',

    icon:
      Users,
  },

  {
    name: 'Subscriptions',

    href:
      '/dashboard/admin/billing/subscriptions',

    icon:
      CreditCard,
  },

  {
    name: 'Invoices',

    href:
      '/dashboard/admin/billing/invoices',

    icon:
      FileText,
  },

  {
    name: 'Payments',

    href:
      '/dashboard/admin/billing/payments',

    icon:
      Receipt,
  },

  {
    name: 'Products',

    href:
      '/dashboard/admin/billing/products',

    icon:
      Package,
  },

  {
    name: 'Plans',

    href:
      '/dashboard/admin/billing/plans',

    icon:
      WalletCards,
  },
];

export default function BillingNav() {
  const pathname =
    usePathname();

  return (
    <div className="overflow-x-auto">
      <div className="flex min-w-max items-center gap-1 border-b">

        {navigation.map(
          (item) => {
            const Icon =
              item.icon;

            const active =
              item.href ===
                '/dashboard/admin/billing'
                ? pathname ===
                  item.href
                : pathname.startsWith(
                    item.href,
                  );

            return (
              <Link
                key={
                  item.href
                }
                href={
                  item.href
                }
                className={`
                  flex items-center gap-2
                  border-b-2
                  px-4 py-3
                  text-sm font-medium
                  transition-colors

                  ${
                    active
                      ? 'border-slate-900 text-slate-950'
                      : 'border-transparent text-slate-500 hover:text-slate-900'
                  }
                `}
              >
                <Icon className="h-4 w-4" />

                {
                  item.name
                }
              </Link>
            );
          },
        )}

      </div>
    </div>
  );
}
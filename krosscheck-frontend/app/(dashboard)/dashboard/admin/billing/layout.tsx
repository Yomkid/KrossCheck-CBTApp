import type {
  ReactNode,
} from 'react';

import BillingNav from '@/components/billing/BillingNav';

export default function BillingLayout({
  children,
}: {
  children:
    ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50">

      <div className="border-b bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">

          <div className="py-6">
            <h1 className="text-2xl font-bold tracking-tight text-slate-950">
              Subscriptions & Billing
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage subscribers, subscriptions, invoices, payments, products and revenue across KrossCheck.
            </p>
          </div>

          <BillingNav />

        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {children}
      </main>

    </div>
  );
}
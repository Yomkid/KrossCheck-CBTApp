'use client';

import {
  useEffect,
  useState,
} from 'react';

import Link from 'next/link';

import {
  ArrowRight,
  Building2,
  CalendarClock,
  CircleDollarSign,
  CreditCard,
  FileClock,
  Loader2,
  RefreshCw,
  TrendingUp,
  Users,
  WalletCards,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Button,
} from '@/components/ui/button';

import {
  Badge,
} from '@/components/ui/badge';

import {
  billingService,
} from '@/lib/services/billing.service';

import type {
  BillingOverviewResponse,
  BillingSubscriptionSummary,
} from '@/types/billing';

/* ============================================================
   HELPERS
============================================================ */

function formatCurrency(
  amount:
    | number
    | string,
) {
  return new Intl.NumberFormat(
    'en-NG',
    {
      style:
        'currency',

      currency:
        'NGN',

      minimumFractionDigits:
        0,

      maximumFractionDigits:
        2,
    },
  ).format(
    Number(amount) ||
      0,
  );
}

function formatDate(
  value?:
    | string
    | null,
) {
  if (!value) {
    return '—';
  }

  const date =
    new Date(value);

  if (
    Number.isNaN(
      date.getTime(),
    )
  ) {
    return '—';
  }

  return date.toLocaleDateString(
    'en-NG',
    {
      day:
        'numeric',

      month:
        'short',

      year:
        'numeric',
    },
  );
}

function getCustomerName(
  subscription:
    BillingSubscriptionSummary,
) {
  if (
    subscription.user
  ) {
    const fullName =
      [
        subscription
          .user
          .firstName,

        subscription
          .user
          .lastName,
      ]
        .filter(
          Boolean,
        )
        .join(' ');

    return (
      fullName ||
      subscription
        .user
        .email
    );
  }

  if (
    subscription.org
  ) {
    return subscription
      .org.name;
  }

  return 'Unknown subscriber';
}

function getCustomerType(
  subscription:
    BillingSubscriptionSummary,
) {
  if (
    subscription.orgId
  ) {
    return 'Organization';
  }

  return 'User';
}

function getStatusClasses(
  status: string,
) {
  switch (
    status
      .toUpperCase()
  ) {
    case 'ACTIVE':
      return 'bg-emerald-100 text-emerald-700 border-emerald-200';

    case 'PENDING':
      return 'bg-amber-100 text-amber-700 border-amber-200';

    case 'EXPIRED':
      return 'bg-slate-100 text-slate-600 border-slate-200';

    case 'CANCELED':
    case 'CANCELLED':
      return 'bg-rose-100 text-rose-700 border-rose-200';

    case 'PAST_DUE':
      return 'bg-orange-100 text-orange-700 border-orange-200';

    default:
      return 'bg-slate-100 text-slate-600 border-slate-200';
  }
}

/* ============================================================
   PAGE
============================================================ */

export default function BillingOverviewPage() {
  const [
    data,
    setData,
  ] =
    useState<BillingOverviewResponse | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(
      true,
    );

  const [
    refreshing,
    setRefreshing,
  ] =
    useState(
      false,
    );

  const [
    error,
    setError,
  ] =
    useState('');

  /* ==========================================================
     FETCH
  ========================================================== */

  const fetchOverview =
    async (
      refresh =
        false,
    ) => {
      if (refresh) {
        setRefreshing(
          true,
        );
      } else {
        setLoading(
          true,
        );
      }

      setError('');

      try {
        const result =
          await billingService.getOverview();

        setData(
          result,
        );
      } catch (
        error
      ) {
        console.error(
          'Failed to load billing overview:',
          error,
        );

        setError(
          'Unable to load billing information.',
        );
      } finally {
        setLoading(
          false,
        );

        setRefreshing(
          false,
        );
      }
    };

  useEffect(
    () => {
      fetchOverview();
    },
    [],
  );

  /* ==========================================================
     LOADING
  ========================================================== */

  if (
    loading
  ) {
    return (
      <div className="flex min-h-[420px] items-center justify-center">

        <div className="text-center">
          <Loader2 className="mx-auto h-7 w-7 animate-spin text-slate-500" />

          <p className="mt-3 text-sm text-slate-500">
            Loading billing overview...
          </p>
        </div>

      </div>
    );
  }

  /* ==========================================================
     ERROR
  ========================================================== */

  if (
    error ||
    !data
  ) {
    return (
      <Card>
        <CardContent className="py-14 text-center">

          <p className="font-medium text-slate-900">
            Billing information could not be loaded
          </p>

          <p className="mt-1 text-sm text-slate-500">
            {error}
          </p>

          <Button
            className="mt-4"
            onClick={() =>
              fetchOverview()
            }
          >
            Try Again
          </Button>

        </CardContent>
      </Card>
    );
  }

  /* ==========================================================
     UI
  ========================================================== */

  return (
    <div className="space-y-6">

      {/* ======================================================
          PAGE ACTIONS
      ====================================================== */}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-xl font-semibold text-slate-950">
            Billing Overview
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Revenue, subscription health and recent billing activity.
          </p>
        </div>

        <Button
          variant="outline"
          disabled={
            refreshing
          }
          onClick={() =>
            fetchOverview(
              true,
            )
          }
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${
              refreshing
                ? 'animate-spin'
                : ''
            }`}
          />

          Refresh
        </Button>

      </div>

      {/* ======================================================
          PRIMARY KPI
      ====================================================== */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">

        <MetricCard
          title="Subscribers"
          value={
            data
              .subscribers
              .total
          }
          subtitle={`${data.subscribers.users} users · ${data.subscribers.organizations} orgs`}
          icon={
            Users
          }
        />

        <MetricCard
          title="Active"
          value={
            data
              .subscriptions
              .active
          }
          subtitle="Active subscriptions"
          icon={
            CreditCard
          }
        />

        <MetricCard
          title="Revenue"
          value={formatCurrency(
            data
              .revenue
              .thisMonth,
          )}
          subtitle="This month"
          icon={
            CircleDollarSign
          }
        />

        <MetricCard
          title="Pending"
          value={formatCurrency(
            data
              .revenue
              .pending,
          )}
          subtitle={`${data.revenue.pendingInvoiceCount} invoices`}
          icon={
            FileClock
          }
        />

        <MetricCard
          title="Expiring Soon"
          value={
            data
              .subscriptions
              .expiringSoon
          }
          subtitle="Within 7 days"
          icon={
            CalendarClock
          }
        />

        <MetricCard
          title="New"
          value={
            data
              .subscriptions
              .newThisMonth
          }
          subtitle="This month"
          icon={
            TrendingUp
          }
        />

      </div>

      {/* ======================================================
          SECONDARY STATS
      ====================================================== */}

      <div className="grid gap-4 lg:grid-cols-3">

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Subscription Health
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            <HealthRow
              label="Active"
              value={
                data
                  .subscriptions
                  .active
              }
            />

            <HealthRow
              label="Pending"
              value={
                data
                  .subscriptions
                  .pending
              }
            />

            <HealthRow
              label="Expired"
              value={
                data
                  .subscriptions
                  .expired
              }
            />

            <HealthRow
              label="Total"
              value={
                data
                  .subscriptions
                  .total
              }
            />

          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Revenue
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            <RevenueRow
              label="Lifetime paid"
              value={formatCurrency(
                data
                  .revenue
                  .total,
              )}
            />

            <RevenueRow
              label="This month"
              value={formatCurrency(
                data
                  .revenue
                  .thisMonth,
              )}
            />

            <RevenueRow
              label="Pending"
              value={formatCurrency(
                data
                  .revenue
                  .pending,
              )}
            />

            <RevenueRow
              label="Paid invoices"
              value={
                data
                  .revenue
                  .paidInvoiceCount
                  .toLocaleString()
              }
            />

          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">
              Subscriber Mix
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            <HealthRow
              label="Individual users"
              value={
                data
                  .subscribers
                  .users
              }
              icon={
                Users
              }
            />

            <HealthRow
              label="Organizations"
              value={
                data
                  .subscribers
                  .organizations
              }
              icon={
                Building2
              }
            />

            <HealthRow
              label="Active user subs"
              value={
                data
                  .subscriptions
                  .activeUsers
              }
            />

            <HealthRow
              label="Active org subs"
              value={
                data
                  .subscriptions
                  .activeOrganizations
              }
            />

          </CardContent>
        </Card>

      </div>

      {/* ======================================================
          RECENT SUBSCRIPTIONS
      ====================================================== */}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">

          <div>
            <CardTitle className="text-base">
              Recent Subscriptions
            </CardTitle>

            <p className="mt-1 text-xs text-slate-500">
              Latest subscription activity across KrossCheck.
            </p>
          </div>

          <Button
            asChild
            size="sm"
            variant="ghost"
          >
            <Link href="/admin/billing/subscriptions">
              View all

              <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>

        </CardHeader>

        <CardContent className="p-0">

          {data
            .recentSubscriptions
            .length ===
          0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No subscriptions yet.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[850px]">

                <thead className="border-y bg-slate-50">
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-500">

                    <th className="px-6 py-3">
                      Subscriber
                    </th>

                    <th className="px-4 py-3">
                      Product
                    </th>

                    <th className="px-4 py-3">
                      Plan
                    </th>

                    <th className="px-4 py-3">
                      Resource
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>

                    <th className="px-4 py-3">
                      Expires
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y">

                  {data.recentSubscriptions.map(
                    (
                      subscription,
                    ) => (
                      <tr
                        key={
                          subscription.id
                        }
                        className="hover:bg-slate-50/70"
                      >

                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-slate-900">
                            {getCustomerName(
                              subscription,
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-500">
                            {getCustomerType(
                              subscription,
                            )}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-sm text-slate-700">
                            {subscription
                              .plan
                              .subscriptionProduct
                              ?.name ||
                              '—'}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-sm font-medium text-slate-800">
                            {
                              subscription
                                .plan
                                .name
                            }
                          </p>

                          <p className="mt-0.5 text-xs font-mono text-slate-400">
                            {
                              subscription
                                .plan
                                .code
                            }
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <p className="text-sm text-slate-700">
                            {subscription
                              .sector
                              ?.name ||
                              subscription.resourceType ||
                              'General'}
                          </p>
                        </td>

                        <td className="px-4 py-4">
                          <Badge
                            variant="outline"
                            className={getStatusClasses(
                              subscription.status,
                            )}
                          >
                            {
                              subscription.status
                            }
                          </Badge>
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {formatDate(
                            subscription.endDate,
                          )}
                        </td>

                      </tr>
                    ),
                  )}

                </tbody>
              </table>

            </div>
          )}

        </CardContent>
      </Card>

      {/* ======================================================
          BOTTOM GRID
      ====================================================== */}

      <div className="grid gap-6 lg:grid-cols-2">

        {/* TOP PLANS */}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">

            <CardTitle className="text-base">
              Popular Plans
            </CardTitle>

            <WalletCards className="h-4 w-4 text-slate-400" />

          </CardHeader>

          <CardContent>

            {data
              .topPlans
              .length ===
            0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No plan activity yet.
              </p>
            ) : (
              <div className="space-y-4">

                {data.topPlans.map(
                  (
                    plan,
                    index,
                  ) => (
                    <div
                      key={
                        plan.id
                      }
                      className="flex items-center justify-between gap-4"
                    >

                      <div className="flex min-w-0 items-center gap-3">

                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                          {index +
                            1}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-900">
                            {
                              plan.name
                            }
                          </p>

                          <p className="truncate text-xs text-slate-500">
                            {plan
                              .product
                              ?.name ||
                              'Unassigned product'}
                          </p>
                        </div>

                      </div>

                      <div className="text-right">
                        <p className="text-sm font-semibold text-slate-900">
                          {
                            plan.subscriptionCount
                          }
                        </p>

                        <p className="text-xs text-slate-400">
                          subscriptions
                        </p>
                      </div>

                    </div>
                  ),
                )}

              </div>
            )}

          </CardContent>
        </Card>

        {/* RECENT INVOICES */}

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">

            <CardTitle className="text-base">
              Recent Invoices
            </CardTitle>

            <Button
              asChild
              variant="ghost"
              size="sm"
            >
              <Link href="/admin/billing/invoices">
                View all

                <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>

          </CardHeader>

          <CardContent>

            {data
              .recentInvoices
              .length ===
            0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No invoices yet.
              </p>
            ) : (
              <div className="space-y-4">

                {data.recentInvoices.map(
                  (
                    invoice,
                  ) => {
                    const subscription =
                      invoice.subscription;

                    const subscriber =
                      subscription
                        ?.user
                        ? [
                            subscription
                              .user
                              .firstName,

                            subscription
                              .user
                              .lastName,
                          ]
                            .filter(
                              Boolean,
                            )
                            .join(
                              ' ',
                            ) ||
                          subscription
                            .user
                            .email
                        : subscription
                            ?.org
                            ?.name ||
                          'Unknown';

                    return (
                      <div
                        key={
                          invoice.id
                        }
                        className="flex items-center justify-between gap-4 border-b pb-4 last:border-0 last:pb-0"
                      >

                        <div className="min-w-0">

                          <div className="flex items-center gap-2">

                            <p className="truncate text-sm font-medium text-slate-900">
                              {
                                invoice.invoiceNumber
                              }
                            </p>

                            <Badge
                              variant="outline"
                              className={getStatusClasses(
                                invoice.status,
                              )}
                            >
                              {
                                invoice.status
                              }
                            </Badge>

                          </div>

                          <p className="mt-1 truncate text-xs text-slate-500">
                            {
                              subscriber
                            }
                            {' · '}
                            {subscription
                              ?.plan
                              ?.name ||
                              'Subscription'}
                          </p>

                        </div>

                        <div className="shrink-0 text-right">

                          <p className="text-sm font-semibold text-slate-900">
                            {formatCurrency(
                              invoice.amount,
                            )}
                          </p>

                          <p className="mt-0.5 text-xs text-slate-400">
                            {formatDate(
                              invoice.createdAt,
                            )}
                          </p>

                        </div>

                      </div>
                    );
                  },
                )}

              </div>
            )}

          </CardContent>
        </Card>

      </div>

    </div>
  );
}

/* ============================================================
   METRIC CARD
============================================================ */

function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
}: {
  title:
    string;

  value:
    string | number;

  subtitle:
    string;

  icon:
    React.ElementType;
}) {
  return (
    <Card>
      <CardContent className="p-4">

        <div className="flex items-start justify-between gap-3">

          <div className="min-w-0">

            <p className="text-xs font-medium text-slate-500">
              {title}
            </p>

            <p className="mt-2 truncate text-xl font-bold tracking-tight text-slate-950">
              {value}
            </p>

            <p className="mt-1 truncate text-[11px] text-slate-400">
              {subtitle}
            </p>

          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100">
            <Icon className="h-4 w-4 text-slate-600" />
          </div>

        </div>

      </CardContent>
    </Card>
  );
}

/* ============================================================
   HEALTH ROW
============================================================ */

function HealthRow({
  label,
  value,
  icon: Icon,
}: {
  label:
    string;

  value:
    string | number;

  icon?:
    React.ElementType;
}) {
  return (
    <div className="flex items-center justify-between">

      <div className="flex items-center gap-2">

        {Icon && (
          <Icon className="h-4 w-4 text-slate-400" />
        )}

        <span className="text-sm text-slate-600">
          {label}
        </span>

      </div>

      <span className="text-sm font-semibold text-slate-900">
        {value}
      </span>

    </div>
  );
}

/* ============================================================
   REVENUE ROW
============================================================ */

function RevenueRow({
  label,
  value,
}: {
  label:
    string;

  value:
    string | number;
}) {
  return (
    <div className="flex items-center justify-between">

      <span className="text-sm text-slate-600">
        {label}
      </span>

      <span className="text-sm font-semibold text-slate-900">
        {value}
      </span>

    </div>
  );
}
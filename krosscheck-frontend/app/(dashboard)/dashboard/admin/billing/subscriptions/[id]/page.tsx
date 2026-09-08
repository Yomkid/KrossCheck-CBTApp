'use client';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import {
  useParams,
  useRouter,
} from 'next/navigation';

import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  CreditCard,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  User,
  XCircle,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Badge,
} from '@/components/ui/badge';

import {
  Button,
} from '@/components/ui/button';

import {
  billingService,
} from '@/lib/services/billing.service';

import type {
  BillingAuditActivity,
  BillingSubscriptionDetailResponse,
} from '@/types/billing';


/* ============================================================
   HELPERS
============================================================ */

function formatCurrency(
  value: number | string,
  currency = 'NGN',
) {
  return new Intl.NumberFormat(
    'en-NG',
    {
      style: 'currency',
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    },
  ).format(
    Number(value) || 0,
  );
}


function formatDate(
  value?: string | null,
) {
  if (!value) {
    return '—';
  }

  const parsed =
    new Date(value);

  if (
    Number.isNaN(
      parsed.getTime(),
    )
  ) {
    return '—';
  }

  return parsed.toLocaleString(
    'en-NG',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    },
  );
}


function statusClasses(
  status: string,
) {
  switch (
    status.toUpperCase()
  ) {
    case 'ACTIVE':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';

    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';

    case 'EXPIRED':
      return 'border-slate-200 bg-slate-100 text-slate-600';

    case 'CANCELED':
      return 'border-rose-200 bg-rose-50 text-rose-700';

    case 'PAST_DUE':
      return 'border-orange-200 bg-orange-50 text-orange-700';

    case 'SUSPENDED':
      return 'border-red-200 bg-red-50 text-red-700';

    case 'TRIALING':
      return 'border-blue-200 bg-blue-50 text-blue-700';

    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}


function activityTitle(
  activity:
    BillingAuditActivity,
) {
  switch (
    activity.action
  ) {
    case 'BILLING_SUBSCRIPTION_CANCELED':
      return 'Subscription canceled';

    case 'BILLING_SUBSCRIPTION_EXTENDED':
      return 'Subscription extended';

    case 'BILLING_SUBSCRIPTION_RECONCILED':
      return 'Subscription reconciled';

    case 'BILLING_SUBSCRIPTION_ACTIVATED':
      return 'Subscription activated';

    case 'BILLING_SUBSCRIPTION_SUSPENDED':
      return 'Subscription suspended';

    default:
      return activity.action
        .replaceAll(
          '_',
          ' ',
        )
        .toLowerCase()
        .replace(
          /\b\w/g,
          (character) =>
            character.toUpperCase(),
        );
  }
}


function activityDescription(
  activity:
    BillingAuditActivity,
) {
  const metadata =
    activity.metadata || {};

  switch (
    activity.action
  ) {
    case 'BILLING_SUBSCRIPTION_EXTENDED':
      return `Extended by ${metadata.days || 0} day(s)${
        metadata.reason
          ? ` · ${metadata.reason}`
          : ''
      }`;

    case 'BILLING_SUBSCRIPTION_CANCELED':
      return metadata.reason
        ? `Reason: ${metadata.reason}`
        : 'Subscription access was canceled.';

    case 'BILLING_SUBSCRIPTION_RECONCILED':
      return metadata.reason
        ? `Reason: ${metadata.reason}`
        : 'Subscription was restored from an existing paid billing record.';

    default:
      return metadata.reason ||
        'Subscription activity recorded.';
  }
}


/* ============================================================
   PAGE
============================================================ */

export default function SubscriptionDetailPage() {
  const params =
    useParams();

  const router =
    useRouter();

  const subscriptionId =
    String(
      params.id,
    );

  const [
    data,
    setData,
  ] =
    useState<BillingSubscriptionDetailResponse | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    actionLoading,
    setActionLoading,
  ] =
    useState(false);

  const [
    error,
    setError,
  ] =
    useState('');


  /* ==========================================================
     FETCH
  ========================================================== */

  const fetchSubscription =
    useCallback(
      async () => {
        setLoading(
          true,
        );

        setError('');

        try {
          const result =
            await billingService.getSubscriptionById(
              subscriptionId,
            );

          setData(
            result,
          );
        } catch (error: any) {
          console.error(
            'Failed to fetch subscription:',
            error,
          );

          setError(
            error?.response
              ?.data
              ?.message ||
              'Unable to load subscription.',
          );
        } finally {
          setLoading(
            false,
          );
        }
      },
      [
        subscriptionId,
      ],
    );

  useEffect(
    () => {
      fetchSubscription();
    },
    [
      fetchSubscription,
    ],
  );


  /* ==========================================================
     ACTIONS
  ========================================================== */

  const handleExtend =
    async () => {
      if (!data) {
        return;
      }

      const value =
        window.prompt(
          'How many days should this subscription be extended?',
          '30',
        );

      if (!value) {
        return;
      }

      const days =
        Number(value);

      if (
        !Number.isInteger(
          days,
        ) ||
        days < 1
      ) {
        alert(
          'Enter a valid number of days.',
        );

        return;
      }

      const reason =
        window.prompt(
          'Reason for extension:',
          'Customer support adjustment',
        ) ||
        undefined;

      setActionLoading(
        true,
      );

      try {
        await billingService.extendSubscription(
          subscriptionId,
          days,
          reason,
        );

        await fetchSubscription();
      } catch (error: any) {
        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to extend subscription.',
        );
      } finally {
        setActionLoading(
          false,
        );
      }
    };


  const handleReconcile =
    async () => {
      const confirmed =
        window.confirm(
          'Reconcile this subscription using an existing paid invoice or completed payment?',
        );

      if (!confirmed) {
        return;
      }

      const reason =
        window.prompt(
          'Reason for reconciliation:',
          'Payment received but subscription access was not activated',
        ) ||
        undefined;

      setActionLoading(
        true,
      );

      try {
        await billingService.reconcileSubscription(
          subscriptionId,
          reason,
        );

        await fetchSubscription();
      } catch (error: any) {
        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to reconcile subscription.',
        );
      } finally {
        setActionLoading(
          false,
        );
      }
    };


  const handleCancel =
    async () => {
      if (!data) {
        return;
      }

      const confirmed =
        window.confirm(
          `Cancel ${data.subscription.plan.name} immediately? Access will end now.`,
        );

      if (!confirmed) {
        return;
      }

      const reason =
        window.prompt(
          'Reason for cancellation:',
        );

      if (
        reason === null
      ) {
        return;
      }

      setActionLoading(
        true,
      );

      try {
        await billingService.cancelSubscription(
          subscriptionId,
          reason ||
            undefined,
        );

        await fetchSubscription();
      } catch (error: any) {
        alert(
          error?.response
            ?.data
            ?.message ||
            'Failed to cancel subscription.',
        );
      } finally {
        setActionLoading(
          false,
        );
      }
    };


  /* ==========================================================
     LOADING
  ========================================================== */

  if (loading) {
    return (
      <div className="flex min-h-[500px] items-center justify-center">

        <div className="text-center">

          <Loader2 className="mx-auto h-7 w-7 animate-spin text-slate-400" />

          <p className="mt-3 text-sm text-slate-500">
            Loading subscription...
          </p>

        </div>

      </div>
    );
  }


  if (
    error ||
    !data
  ) {
    return (
      <Card>

        <CardContent className="py-16 text-center">

          <XCircle className="mx-auto h-9 w-9 text-rose-400" />

          <h2 className="mt-4 font-semibold text-slate-900">
            Subscription unavailable
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            {error}
          </p>

          <Button
            className="mt-5"
            variant="outline"
            onClick={() =>
              router.back()
            }
          >
            Go Back
          </Button>

        </CardContent>

      </Card>
    );
  }


  const {
    subscription,
    summary,
    activity,
  } =
    data;

  const subscriberName =
    subscription.user
      ? [
          subscription.user
            .firstName,

          subscription.user
            .lastName,
        ]
          .filter(Boolean)
          .join(' ') ||
        subscription.user.email
      : subscription.org
          ?.name ||
        'Unknown subscriber';

  const subscriberDetail =
    subscription.user
      ? subscription.user.email
      : subscription.org
          ?.slug ||
        '—';


  return (
    <div className="space-y-6">

      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

        <div>

          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 mb-3"
            onClick={() =>
              router.push(
                '/dashboard/admin/billing/subscriptions',
              )
            }
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Subscriptions
          </Button>

          <div className="flex flex-wrap items-center gap-3">

            <h2 className="text-2xl font-bold tracking-tight text-slate-950">
              Subscription
            </h2>

            <Badge
              variant="outline"
              className={statusClasses(
                subscription.status,
              )}
            >
              {
                subscription.status
              }
            </Badge>

          </div>

          <p className="mt-2 font-mono text-xs text-slate-400">
            {subscription.id}
          </p>

        </div>


        <div className="flex flex-wrap gap-2">

          <Button
            variant="outline"
            disabled={
              actionLoading
            }
            onClick={
              fetchSubscription
            }
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>


          {subscription.status !==
            'CANCELED' && (
            <Button
              variant="outline"
              disabled={
                actionLoading
              }
              onClick={
                handleExtend
              }
            >
              <CalendarClock className="mr-2 h-4 w-4" />
              Extend
            </Button>
          )}


          {subscription.status !==
            'ACTIVE' &&
            subscription.status !==
              'CANCELED' && (
              <Button
                variant="outline"
                disabled={
                  actionLoading
                }
                onClick={
                  handleReconcile
                }
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reconcile
              </Button>
            )}


          {subscription.status !==
            'CANCELED' &&
            subscription.status !==
              'EXPIRED' && (
              <Button
                variant="destructive"
                disabled={
                  actionLoading
                }
                onClick={
                  handleCancel
                }
              >
                Cancel
              </Button>
            )}

        </div>

      </div>


      {/* ======================================================
          SUMMARY
      ====================================================== */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">

        <SummaryCard
          title="Total Paid"
          value={formatCurrency(
            summary.totalPaid,
          )}
          icon={
            CircleDollarSign
          }
        />

        <SummaryCard
          title="Invoices"
          value={
            summary.invoiceCount
          }
          icon={
            FileText
          }
        />

        <SummaryCard
          title="Payment Attempts"
          value={
            summary.paymentAttempts
          }
          icon={
            CreditCard
          }
        />

        <SummaryCard
          title="Completed"
          value={
            summary.completedPayments
          }
          icon={
            CheckCircle2
          }
        />

        <SummaryCard
          title="Days Remaining"
          value={
            summary.daysRemaining
          }
          icon={
            Clock3
          }
        />

      </div>


      {/* ======================================================
          SUBSCRIBER + PLAN
      ====================================================== */}

      <div className="grid gap-6 lg:grid-cols-2">

        <Card>

          <CardHeader>
            <CardTitle className="text-base">
              Subscriber
            </CardTitle>
          </CardHeader>

          <CardContent>

            <div className="flex items-start gap-4">

              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-100">

                {subscription.org ? (
                  <Building2 className="h-5 w-5 text-slate-600" />
                ) : (
                  <User className="h-5 w-5 text-slate-600" />
                )}

              </div>

              <div>

                <p className="font-semibold text-slate-950">
                  {
                    subscriberName
                  }
                </p>

                <p className="mt-1 text-sm text-slate-500">
                  {
                    subscriberDetail
                  }
                </p>

                {subscription.user
                  ?.phone && (
                  <p className="mt-1 text-sm text-slate-500">
                    {
                      subscription.user.phone
                    }
                  </p>
                )}

                <Badge
                  variant="outline"
                  className="mt-3"
                >
                  {subscription.org
                    ? 'Organization'
                    : 'User'}
                </Badge>

              </div>

            </div>

          </CardContent>

        </Card>


        <Card>

          <CardHeader>
            <CardTitle className="text-base">
              Product & Plan
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">

            <InfoRow
              label="Product"
              value={
                subscription.plan
                  .subscriptionProduct
                  ?.name ||
                'Unassigned'
              }
            />

            <InfoRow
              label="Plan"
              value={
                subscription.plan.name
              }
            />

            <InfoRow
              label="Plan Code"
              value={
                subscription.plan.code
              }
              mono
            />

            <InfoRow
              label="Price"
              value={formatCurrency(
                subscription.plan.price,
              )}
            />

            <InfoRow
              label="Billing Cycle"
              value={
                subscription.plan.billingCycle
              }
            />

          </CardContent>

        </Card>

      </div>


      {/* ======================================================
          ACCESS
      ====================================================== */}

      <Card>

        <CardHeader>
          <CardTitle className="text-base">
            Subscription Access
          </CardTitle>
        </CardHeader>

        <CardContent>

          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-4">

            <InfoBlock
              label="Started"
              value={formatDate(
                subscription.startDate,
              )}
            />

            <InfoBlock
              label="Expires"
              value={formatDate(
                subscription.endDate,
              )}
            />

            <InfoBlock
              label="Canceled"
              value={formatDate(
                subscription.canceledAt,
              )}
            />

            <InfoBlock
              label="Resource"
              value={
                subscription.sector
                  ?.name ||
                subscription.resourceType ||
                'General'
              }
            />

          </div>

          {subscription.sector && (
            <div className="mt-5 rounded-xl border bg-slate-50 p-4">

              <div className="flex items-center gap-2">

                <ShieldCheck className="h-4 w-4 text-slate-500" />

                <p className="text-sm font-medium text-slate-900">
                  {
                    subscription.sector.name
                  }
                </p>

              </div>

              <p className="mt-1 font-mono text-xs text-slate-500">
                {
                  subscription.sector.code
                }
              </p>

            </div>
          )}

        </CardContent>

      </Card>


      {/* ======================================================
          INVOICES
      ====================================================== */}

      <Card>

        <CardHeader>
          <CardTitle className="text-base">
            Billing History
          </CardTitle>
        </CardHeader>

        <CardContent className="p-0">

          {subscription.invoices.length ===
          0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No invoices for this subscription.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[850px]">

                <thead className="border-y bg-slate-50">

                  <tr className="text-left text-xs font-medium uppercase text-slate-500">

                    <th className="px-6 py-3">
                      Invoice
                    </th>

                    <th className="px-4 py-3">
                      Amount
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>

                    <th className="px-4 py-3">
                      Payments
                    </th>

                    <th className="px-4 py-3">
                      Created
                    </th>

                    <th className="px-4 py-3">
                      Paid
                    </th>

                  </tr>

                </thead>

                <tbody className="divide-y">

                  {subscription.invoices.map(
                    (invoice) => (
                      <tr
                        key={
                          invoice.id
                        }
                        className="hover:bg-slate-50"
                      >

                        <td className="px-6 py-4">

                          <p className="text-sm font-medium text-slate-900">
                            {invoice.invoiceNumber ||
                              invoice.id}
                          </p>

                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            invoice.amount,
                            invoice.currency,
                          )}
                        </td>

                        <td className="px-4 py-4">

                          <Badge variant="outline">
                            {
                              invoice.status
                            }
                          </Badge>

                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {
                            invoice.payment.length
                          }
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {formatDate(
                            invoice.createdAt,
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {formatDate(
                            invoice.paidAt,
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
          PAYMENT ATTEMPTS
      ====================================================== */}

      <Card>

        <CardHeader>
          <CardTitle className="text-base">
            Payment Attempts
          </CardTitle>
        </CardHeader>

        <CardContent>

          {subscription.invoices.flatMap(
            (invoice) =>
              invoice.payment,
          ).length === 0 ? (
            <div className="rounded-xl border border-dashed py-10 text-center text-sm text-slate-500">
              No payment attempts recorded.
            </div>
          ) : (
            <div className="space-y-3">

              {subscription.invoices.flatMap(
                (invoice) =>
                  invoice.payment.map(
                    (payment: any) => ({
                      ...payment,
                      invoice,
                    }),
                  ),
              ).map(
                (payment) => (
                  <div
                    key={
                      payment.id
                    }
                    className="flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center"
                  >

                    <div>

                      <p className="font-mono text-sm font-medium text-slate-900">
                        {
                          payment.reference
                        }
                      </p>

                      <p className="mt-1 text-xs text-slate-500">
                        {payment.invoice.invoiceNumber ||
                          'Invoice'}
                        {' · '}
                        {
                          payment.method
                        }
                      </p>

                    </div>

                    <div className="flex items-center gap-4">

                      <div className="text-right">

                        <p className="text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            payment.amount,
                          )}
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                          {formatDate(
                            payment.createdAt,
                          )}
                        </p>

                      </div>

                      <Badge
                        variant="outline"
                        className={statusClasses(
                          payment.status ===
                            'COMPLETED'
                            ? 'ACTIVE'
                            : payment.status,
                        )}
                      >
                        {
                          payment.status
                        }
                      </Badge>

                    </div>

                  </div>
                ),
              )}

            </div>
          )}

        </CardContent>

      </Card>


      {/* ======================================================
          ACTIVITY
      ====================================================== */}

      <Card>

        <CardHeader>

          <CardTitle className="text-base">
            Activity
          </CardTitle>

          <p className="text-xs text-slate-500">
            Administrative changes to this subscription.
          </p>

        </CardHeader>

        <CardContent>

          {activity.length ===
          0 ? (
            <div className="rounded-xl border border-dashed py-10 text-center">

              <Clock3 className="mx-auto h-7 w-7 text-slate-300" />

              <p className="mt-3 text-sm text-slate-500">
                No administrative activity yet.
              </p>

            </div>
          ) : (
            <div className="relative">

              <div className="absolute bottom-3 left-[17px] top-3 w-px bg-slate-200" />

              <div className="space-y-6">

                {activity.map(
                  (entry) => {
                    const actorName =
                      entry.user
                        ? [
                            entry.user.firstName,
                            entry.user.lastName,
                          ]
                            .filter(Boolean)
                            .join(' ') ||
                          entry.user.email
                        : 'System';

                    return (
                      <div
                        key={
                          entry.id
                        }
                        className="relative flex gap-4"
                      >

                        <div className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border bg-white">

                          <Clock3 className="h-4 w-4 text-slate-500" />

                        </div>

                        <div className="min-w-0 flex-1 pb-1">

                          <div className="flex flex-col justify-between gap-1 sm:flex-row">

                            <div>

                              <p className="text-sm font-medium text-slate-900">
                                {activityTitle(
                                  entry,
                                )}
                              </p>

                              <p className="mt-1 text-sm text-slate-500">
                                {activityDescription(
                                  entry,
                                )}
                              </p>

                            </div>

                            <span className="shrink-0 text-xs text-slate-400">
                              {formatDate(
                                entry.createdAt,
                              )}
                            </span>

                          </div>

                          <p className="mt-2 text-xs text-slate-400">
                            Performed by{' '}
                            <span className="font-medium text-slate-600">
                              {
                                actorName
                              }
                            </span>
                          </p>

                        </div>

                      </div>
                    );
                  },
                )}

              </div>

            </div>
          )}

        </CardContent>

      </Card>

    </div>
  );
}


/* ============================================================
   COMPONENTS
============================================================ */

function SummaryCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;

  value:
    string | number;

  icon:
    React.ElementType;
}) {
  return (
    <Card>

      <CardContent className="p-4">

        <div className="flex items-start justify-between gap-3">

          <div>

            <p className="text-xs text-slate-500">
              {title}
            </p>

            <p className="mt-2 text-xl font-bold text-slate-950">
              {value}
            </p>

          </div>

          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100">

            <Icon className="h-4 w-4 text-slate-600" />

          </div>

        </div>

      </CardContent>

    </Card>
  );
}


function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value:
    string | number;
  mono?: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-5">

      <span className="text-sm text-slate-500">
        {label}
      </span>

      <span
        className={`text-right text-sm font-medium text-slate-900 ${
          mono
            ? 'font-mono'
            : ''
        }`}
      >
        {value}
      </span>

    </div>
  );
}


function InfoBlock({
  label,
  value,
}: {
  label: string;
  value:
    string | number;
}) {
  return (
    <div>

      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <p className="mt-2 text-sm font-medium text-slate-900">
        {value}
      </p>

    </div>
  );
}
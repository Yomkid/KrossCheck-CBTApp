'use client';

import {
  useCallback,
  useEffect,
  useState,
} from 'react';

import type {
  ElementType,
} from 'react'

import {
  useParams,
  useRouter,
} from 'next/navigation';

import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Loader2,
  RefreshCw,
  User,
  WalletCards,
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
  BillingSubscriberDetailResponse,
} from '@/types/billing';


function money(
  value:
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
    Number(value) || 0,
  );
}


function date(
  value?: string | null,
) {
  if (!value) {
    return '—';
  }

  return new Date(
    value,
  ).toLocaleString(
    'en-NG',
    {
      day:
        'numeric',

      month:
        'short',

      year:
        'numeric',

      hour:
        '2-digit',

      minute:
        '2-digit',
    },
  );
}


function statusClass(
  status: string,
) {
  switch (
    status.toUpperCase()
  ) {
    case 'ACTIVE':
    case 'COMPLETED':
    case 'PAID':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';

    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';

    case 'EXPIRED':
      return 'border-slate-200 bg-slate-100 text-slate-600';

    case 'CANCELED':
    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-700';

    case 'PAST_DUE':
      return 'border-orange-200 bg-orange-50 text-orange-700';

    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}


export default function SubscriberDetailPage() {
  const params =
    useParams();

  const router =
    useRouter();

  const type =
    String(
      params.type,
    ) as
      | 'user'
      | 'org';

  const id =
    String(
      params.id,
    );

  const [
    data,
    setData,
  ] =
    useState<BillingSubscriberDetailResponse | null>(
      null,
    );

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    error,
    setError,
  ] =
    useState('');


  const fetchSubscriber =
    useCallback(
      async () => {
        setLoading(
          true,
        );

        setError('');

        try {
          const result =
            await billingService.getSubscriberById(
              type,
              id,
            );

          setData(
            result,
          );
        } catch (error: any) {
          console.error(
            error,
          );

          setError(
            error?.response
              ?.data
              ?.message ||
              'Unable to load subscriber',
          );
        } finally {
          setLoading(
            false,
          );
        }
      },

      [
        type,
        id,
      ],
    );


  useEffect(
    () => {
      fetchSubscriber();
    },
    [
      fetchSubscriber,
    ],
  );


  if (loading) {
    return (
      <div className="flex min-h-[500px] items-center justify-center">

        <Loader2 className="h-7 w-7 animate-spin text-slate-400" />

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

          <p className="text-sm text-rose-600">
            {error}
          </p>

          <Button
            variant="outline"
            className="mt-4"
            onClick={() =>
              router.push(
                '/dashboard/admin/billing/subscribers',
              )
            }
          >
            Go Back
          </Button>

        </CardContent>

      </Card>
    );
  }


  const {
    subscriber,
    summary,
  } =
    data;


  const name =
    data.type ===
    'USER'
      ? [
          subscriber.firstName,
          subscriber.lastName,
        ]
          .filter(Boolean)
          .join(' ') ||
        subscriber.email ||
        'Unknown user'
      : subscriber.name ||
        'Unknown organization';


  return (
    <div className="space-y-6">

      {/* HEADER */}

      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">

        <div>

          <Button
            variant="ghost"
            size="sm"
            className="-ml-3 mb-3"
            onClick={() =>
              router.push(
                '/dashboard/admin/billing/subscribers',
              )
            }
          >
            <ArrowLeft className="mr-2 h-4 w-4" />

            Subscribers
          </Button>


          <div className="flex items-center gap-3">

            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100">

              {data.type ===
              'ORGANIZATION' ? (
                <Building2 className="h-5 w-5 text-slate-600" />
              ) : (
                <User className="h-5 w-5 text-slate-600" />
              )}

            </div>


            <div>

              <h2 className="text-2xl font-bold text-slate-950">
                {name}
              </h2>

              <p className="mt-1 text-sm text-slate-500">
                {subscriber.email ||
                  subscriber.slug ||
                  'KrossCheck subscriber'}
              </p>

            </div>

          </div>

        </div>


        <Button
          variant="outline"
          onClick={
            fetchSubscriber
          }
        >
          <RefreshCw className="mr-2 h-4 w-4" />

          Refresh
        </Button>

      </div>


      {/* SUMMARY */}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">

        <Metric
          label="Total Paid"
          value={money(
            summary.totalPaid,
          )}
          icon={
            WalletCards
          }
        />

        <Metric
          label="Subscriptions"
          value={
            summary.subscriptions
          }
          icon={
            CreditCard
          }
        />

        <Metric
          label="Active"
          value={
            summary.activeSubscriptions
          }
          icon={
            CheckCircle2
          }
        />

        <Metric
          label="Invoices"
          value={
            summary.invoiceCount
          }
          icon={
            FileText
          }
        />

        <Metric
          label="Payments"
          value={
            summary.completedPayments
          }
          icon={
            CreditCard
          }
        />

      </div>


      {/* CUSTOMER */}

      <Card>

        <CardHeader>

          <CardTitle className="text-base">
            Customer Details
          </CardTitle>

        </CardHeader>

        <CardContent>

          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">

            <Info
              label="Type"
              value={
                data.type
              }
            />

            <Info
              label="Email"
              value={
                subscriber.email ||
                '—'
              }
            />

            <Info
              label="Phone"
              value={
                subscriber.phone ||
                '—'
              }
            />

            <Info
              label="Customer Since"
              value={date(
                subscriber.createdAt,
              )}
            />

          </div>

        </CardContent>

      </Card>


      {/* SUBSCRIPTIONS */}

      <Card>

        <CardHeader>

          <CardTitle className="text-base">
            Subscriptions
          </CardTitle>

        </CardHeader>

        <CardContent className="p-0">

          {!data.subscriptions.length ? (
            <div className="py-12 text-center text-sm text-slate-500">
              No subscriptions.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[950px]">

                <thead className="border-y bg-slate-50">

                  <tr className="text-left text-xs font-medium uppercase text-slate-500">

                    <th className="px-6 py-3">
                      Product
                    </th>

                    <th className="px-4 py-3">
                      Plan
                    </th>

                    <th className="px-4 py-3">
                      Resource
                    </th>

                    <th className="px-4 py-3">
                      Amount
                    </th>

                    <th className="px-4 py-3">
                      Status
                    </th>

                    <th className="px-4 py-3">
                      Started
                    </th>

                    <th className="px-4 py-3">
                      Expires
                    </th>

                  </tr>

                </thead>

                <tbody className="divide-y">

                  {data.subscriptions.map(
                    (
                      subscription,
                    ) => (
                      <tr
                        key={
                          subscription.id
                        }
                        className="cursor-pointer hover:bg-slate-50"
                        onClick={() =>
                          router.push(
                            `/dashboard/admin/billing/subscriptions/${subscription.id}`,
                          )
                        }
                      >

                        <td className="px-6 py-4 text-sm text-slate-700">
                          {subscription.plan
                            .subscriptionProduct
                            ?.name ||
                            '—'}
                        </td>

                        <td className="px-4 py-4">

                          <p className="text-sm font-medium text-slate-900">
                            {
                              subscription.plan.name
                            }
                          </p>

                          <p className="mt-1 font-mono text-xs text-slate-400">
                            {
                              subscription.plan.code
                            }
                          </p>

                        </td>

                        <td className="px-4 py-4 text-sm text-slate-600">
                          {subscription.sector
                            ?.name ||
                            subscription.resourceType ||
                            'General'}
                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-slate-900">
                          {money(
                            subscription.plan.price,
                          )}
                        </td>

                        <td className="px-4 py-4">

                          <Badge
                            variant="outline"
                            className={statusClass(
                              subscription.status,
                            )}
                          >
                            {
                              subscription.status
                            }
                          </Badge>

                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {date(
                            subscription.startDate,
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {date(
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


      {/* INVOICES */}

      <Card>

        <CardHeader>

          <CardTitle className="text-base">
            Invoice History
          </CardTitle>

        </CardHeader>

        <CardContent className="space-y-3">

          {!data.invoices.length ? (
            <p className="text-sm text-slate-500">
              No invoices.
            </p>
          ) : (
            data.invoices.map(
              (invoice) => (
                <div
                  key={
                    invoice.id
                  }
                  className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                >

                  <div>

                    <p className="font-mono text-sm font-medium text-slate-900">
                      {invoice.invoiceNumber ||
                        invoice.id}
                    </p>

                    <p className="mt-1 text-xs text-slate-500">
                      {
                        invoice.subscription.plan.name
                      }
                    </p>

                  </div>


                  <div className="flex items-center gap-4">

                    <div className="text-right">

                      <p className="text-sm font-semibold text-slate-900">
                        {money(
                          invoice.amount,
                        )}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {date(
                          invoice.createdAt,
                        )}
                      </p>

                    </div>


                    <Badge
                      variant="outline"
                      className={statusClass(
                        invoice.status,
                      )}
                    >
                      {
                        invoice.status
                      }
                    </Badge>

                  </div>

                </div>
              ),
            )
          )}

        </CardContent>

      </Card>


      {/* PAYMENTS */}

      <Card>

        <CardHeader>

          <CardTitle className="text-base">
            Payment History
          </CardTitle>

        </CardHeader>

        <CardContent className="space-y-3">

          {!data.payments.length ? (
            <p className="text-sm text-slate-500">
              No payment attempts.
            </p>
          ) : (
            data.payments.map(
              (payment) => (
                <div
                  key={
                    payment.id
                  }
                  className="flex flex-col justify-between gap-3 rounded-xl border p-4 sm:flex-row sm:items-center"
                >

                  <div>

                    <p className="font-mono text-sm font-medium text-slate-900">
                      {
                        payment.reference
                      }
                    </p>

                    <p className="mt-1 text-xs uppercase text-slate-500">
                      {
                        payment.method
                      }
                    </p>

                  </div>


                  <div className="flex items-center gap-4">

                    <div className="text-right">

                      <p className="text-sm font-semibold">
                        {money(
                          payment.amount,
                        )}
                      </p>

                      <p className="mt-1 text-xs text-slate-400">
                        {date(
                          payment.createdAt,
                        )}
                      </p>

                    </div>


                    <Badge
                      variant="outline"
                      className={statusClass(
                        payment.status,
                      )}
                    >
                      {
                        payment.status
                      }
                    </Badge>

                  </div>

                </div>
              ),
            )
          )}

        </CardContent>

      </Card>

    </div>
  );
}


function Metric({
  label,
  value,
  icon: Icon,
}: {
  label: string;

  value:
    string | number;

  icon: ElementType;
}) {
  return (
    <Card>

      <CardContent className="p-4">

        <div className="flex justify-between gap-3">

          <div>

            <p className="text-xs text-slate-500">
              {label}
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


function Info({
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
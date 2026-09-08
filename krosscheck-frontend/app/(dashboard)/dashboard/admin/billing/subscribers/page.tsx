'use client';

import {
  useEffect,
  useState,
} from 'react';

import {
  useRouter,
} from 'next/navigation';

import {
  Building2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  User,
  Users,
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
  Input,
} from '@/components/ui/input';

import {
  Badge,
} from '@/components/ui/badge';

import {
  billingService,
} from '@/lib/services/billing.service';

import type {
  BillingSubscriber,
  PaginatedBillingSubscribers,
} from '@/types/billing';

function formatCurrency(
  amount:
    | number
    | string,
) {
  return new Intl.NumberFormat(
    'en-NG',
    {
      style: 'currency',
      currency: 'NGN',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    },
  ).format(
    Number(amount) || 0,
  );
}

function formatDate(
  value?: string | null,
) {
  if (!value) {
    return '—';
  }

  return new Date(
    value,
  ).toLocaleDateString(
    'en-NG',
    {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    },
  );
}

export default function SubscribersPage() {
  const [
    data,
    setData,
  ] =
    useState<PaginatedBillingSubscribers | null>(
      null,
    );

  const router =
    useRouter();

  const [
    loading,
    setLoading,
  ] =
    useState(true);

  const [
    search,
    setSearch,
  ] =
    useState('');

  const [
    type,
    setType,
  ] =
    useState('');

  const [
    status,
    setStatus,
  ] =
    useState('');

  const [
    page,
    setPage,
  ] =
    useState(1);

  const [
    selectedSubscriber,
    setSelectedSubscriber,
  ] =
    useState<BillingSubscriber | null>(
      null,
    );

  const fetchSubscribers =
    async () => {
      setLoading(true);

      try {
        const result =
          await billingService.getSubscribers({
            search:
              search || undefined,

            type:
              type
                ? (type as 'user' | 'org')
                : undefined,

            status:
              status || undefined,

            page,

            limit: 20,
          });

        setData(result);
      } catch (error) {
        console.error(
          'Failed to fetch subscribers:',
          error,
        );
      } finally {
        setLoading(false);
      }
    };

  useEffect(
    () => {
      const timer =
        setTimeout(
          () => {
            fetchSubscribers();
          },
          300,
        );

      return () =>
        clearTimeout(timer);
    },
    [
      search,
      type,
      status,
      page,
    ],
  );

  return (
    <div className="space-y-6">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-xl font-semibold text-slate-950">
            Subscribers
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Customers and organizations that have subscribed to KrossCheck products.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={
            fetchSubscribers
          }
        >
          <RefreshCw className="mr-2 h-4 w-4" />

          Refresh
        </Button>

      </div>

      <Card>
        <CardContent className="p-4">

          <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">

            <div className="relative">

              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <Input
                value={search}
                onChange={(e) => {
                  setSearch(
                    e.target.value,
                  );

                  setPage(1);
                }}
                placeholder="Search subscriber..."
                className="pl-9"
              />

            </div>

            <select
              value={type}
              onChange={(e) => {
                setType(
                  e.target.value,
                );

                setPage(1);
              }}
              className="h-10 rounded-md border bg-white px-3 text-sm"
            >
              <option value="">
                All types
              </option>

              <option value="user">
                Users
              </option>

              <option value="org">
                Organizations
              </option>
            </select>

            <select
              value={status}
              onChange={(e) => {
                setStatus(
                  e.target.value,
                );

                setPage(1);
              }}
              className="h-10 rounded-md border bg-white px-3 text-sm"
            >
              <option value="">
                All statuses
              </option>

              <option value="ACTIVE">
                Active
              </option>

              <option value="PENDING">
                Pending
              </option>

              <option value="EXPIRED">
                Expired
              </option>
            </select>

          </div>

        </CardContent>
      </Card>

      <Card>

        <CardHeader className="flex flex-row items-center justify-between">

          <div>
            <CardTitle className="text-base">
              All Subscribers
            </CardTitle>

            <p className="mt-1 text-xs text-slate-500">
              {data?.pagination.total || 0} subscribers found
            </p>
          </div>

          <Users className="h-5 w-5 text-slate-400" />

        </CardHeader>

        <CardContent className="p-0">

          {loading ? (
            <div className="flex h-64 items-center justify-center">

              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />

            </div>
          ) : !data?.data.length ? (
            <div className="py-16 text-center">

              <Users className="mx-auto h-9 w-9 text-slate-300" />

              <p className="mt-3 text-sm font-medium text-slate-700">
                No subscribers found
              </p>

            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[950px]">

                <thead className="border-y bg-slate-50">
                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-500">

                    <th className="px-6 py-3">
                      Subscriber
                    </th>

                    <th className="px-4 py-3">
                      Type
                    </th>

                    <th className="px-4 py-3">
                      Subscriptions
                    </th>

                    <th className="px-4 py-3">
                      Active
                    </th>

                    <th className="px-4 py-3">
                      Total Paid
                    </th>

                    <th className="px-4 py-3">
                      Last Activity
                    </th>

                  </tr>
                </thead>

                <tbody className="divide-y">

                  {data.data.map(
                    (subscriber) => (
                      <tr
                        key={`${subscriber.type}-${subscriber.id}`}
                        className="cursor-pointer hover:bg-slate-50"
                        onClick={() =>
                          router.push(
                            `/dashboard/admin/billing/subscribers/${subscriber.type ===
                              'ORGANIZATION'
                              ? 'org'
                              : 'user'
                            }/${subscriber.id}`,
                          )
                        }
                      >

                        <td className="px-6 py-4">

                          <div className="flex items-center gap-3">

                            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100">

                              {subscriber.type ===
                                'ORGANIZATION' ? (
                                <Building2 className="h-4 w-4 text-slate-600" />
                              ) : (
                                <User className="h-4 w-4 text-slate-600" />
                              )}

                            </div>

                            <div>

                              <p className="text-sm font-medium text-slate-900">
                                {
                                  subscriber.name
                                }
                              </p>

                              <p className="text-xs text-slate-500">
                                {subscriber.email ||
                                  subscriber.slug ||
                                  '—'}
                              </p>

                            </div>

                          </div>

                        </td>

                        <td className="px-4 py-4">

                          <Badge variant="outline">
                            {
                              subscriber.type
                            }
                          </Badge>

                        </td>

                        <td className="px-4 py-4 text-sm font-medium text-slate-800">
                          {
                            subscriber.subscriptionCount
                          }
                        </td>

                        <td className="px-4 py-4">

                          <Badge
                            variant="outline"
                            className="border-emerald-200 bg-emerald-50 text-emerald-700"
                          >
                            {
                              subscriber.activeSubscriptions
                            }
                          </Badge>

                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            subscriber.totalPaid,
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-500">
                          {formatDate(
                            subscriber.latestSubscriptionAt,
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

      {data &&
        data.pagination.totalPages >
        1 && (
          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-500">
              Page{' '}
              {
                data.pagination.page
              }{' '}
              of{' '}
              {
                data.pagination.totalPages
              }
            </p>

            <div className="flex gap-2">

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page <= 1
                }
                onClick={() =>
                  setPage(
                    (prev) =>
                      Math.max(
                        prev - 1,
                        1,
                      ),
                  )
                }
              >
                <ChevronLeft className="mr-1 h-4 w-4" />
                Previous
              </Button>

              <Button
                variant="outline"
                size="sm"
                disabled={
                  page >=
                  data.pagination.totalPages
                }
                onClick={() =>
                  setPage(
                    (prev) =>
                      prev + 1,
                  )
                }
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>

            </div>

          </div>
        )}

      {selectedSubscriber && (
        <SubscriberDrawer
          subscriber={
            selectedSubscriber
          }
          onClose={() =>
            setSelectedSubscriber(
              null,
            )
          }
        />
      )}

    </div>
  );
}

function SubscriberDrawer({
  subscriber,
  onClose,
}: {
  subscriber: BillingSubscriber;

  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50">

      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />

      <div className="absolute right-0 top-0 h-full w-full max-w-lg overflow-y-auto bg-white shadow-xl">

        <div className="border-b p-6">

          <div className="flex items-start justify-between">

            <div>

              <h3 className="text-lg font-semibold text-slate-950">
                {
                  subscriber.name
                }
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                {subscriber.email ||
                  subscriber.slug}
              </p>

            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={
                onClose
              }
            >
              Close
            </Button>

          </div>

        </div>

        <div className="space-y-6 p-6">

          <div className="grid grid-cols-2 gap-4">

            <StatBox
              label="Total Paid"
              value={formatCurrency(
                subscriber.totalPaid,
              )}
            />

            <StatBox
              label="Subscriptions"
              value={
                subscriber.subscriptionCount
              }
            />

            <StatBox
              label="Active"
              value={
                subscriber.activeSubscriptions
              }
            />

            <StatBox
              label="Pending"
              value={
                subscriber.pendingSubscriptions
              }
            />

          </div>

          <div>

            <h4 className="mb-3 text-sm font-semibold text-slate-900">
              Subscriptions
            </h4>

            <div className="space-y-3">

              {subscriber.subscriptions.map(
                (subscription) => (
                  <div
                    key={
                      subscription.id
                    }
                    className="rounded-lg border p-4"
                  >

                    <div className="flex items-start justify-between gap-3">

                      <div>

                        <p className="text-sm font-medium text-slate-900">
                          {
                            subscription.plan.name
                          }
                        </p>

                        <p className="mt-1 text-xs text-slate-500">
                          {
                            subscription.plan.subscriptionProduct
                              ?.name
                          }
                        </p>

                      </div>

                      <Badge variant="outline">
                        {
                          subscription.status
                        }
                      </Badge>

                    </div>

                    <p className="mt-3 text-xs text-slate-500">
                      {formatDate(
                        subscription.startDate,
                      )}
                      {' → '}
                      {formatDate(
                        subscription.endDate,
                      )}
                    </p>

                  </div>
                ),
              )}

            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

function StatBox({
  label,
  value,
}: {
  label: string;

  value:
  | string
  | number;
}) {
  return (
    <div className="rounded-lg border bg-slate-50 p-4">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="mt-2 text-lg font-semibold text-slate-950">
        {value}
      </p>

    </div>
  );
}
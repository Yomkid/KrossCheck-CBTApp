'use client';

import {
  useEffect,
  useState,
} from 'react';

import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

import {
  Input,
} from '@/components/ui/input';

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
  BillingInvoice,
  PaginatedBillingInvoices,
} from '@/types/billing';

function formatCurrency(
  amount: number | string,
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
    Number(amount) || 0,
  );
}

function formatDate(
  value?: string | null,
) {
  if (!value) return '—';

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

function getSubscriber(
  invoice: BillingInvoice,
) {
  const subscription =
    invoice.subscription;

  if (subscription.user) {
    return (
      [
        subscription.user.firstName,
        subscription.user.lastName,
      ]
        .filter(Boolean)
        .join(' ') ||
      subscription.user.email
    );
  }

  return (
    subscription.org?.name ||
    'Unknown'
  );
}

function statusClass(
  status: string,
) {
  switch (
    status.toUpperCase()
  ) {
    case 'PAID':
      return 'border-emerald-200 bg-emerald-50 text-emerald-700';

    case 'PENDING':
      return 'border-amber-200 bg-amber-50 text-amber-700';

    case 'FAILED':
      return 'border-rose-200 bg-rose-50 text-rose-700';

    case 'REFUNDED':
      return 'border-blue-200 bg-blue-50 text-blue-700';

    default:
      return 'border-slate-200 bg-slate-50 text-slate-600';
  }
}

export default function InvoicesPage() {
  const [
    data,
    setData,
  ] =
    useState<PaginatedBillingInvoices | null>(
      null,
    );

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
    status,
    setStatus,
  ] =
    useState('');

  const [
    type,
    setType,
  ] =
    useState('');

  const [
    page,
    setPage,
  ] =
    useState(1);

  const [
    selectedInvoice,
    setSelectedInvoice,
  ] =
    useState<BillingInvoice | null>(
      null,
    );

  const fetchInvoices =
    async () => {
      setLoading(true);

      try {
        const result =
          await billingService.getAdminInvoices({
            search:
              search || undefined,

            status:
              status || undefined,

            type:
              type
                ? (type as 'user' | 'org')
                : undefined,

            page,

            limit: 20,
          });

        setData(result);
      } catch (error) {
        console.error(
          'Failed to load invoices:',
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
          fetchInvoices,
          300,
        );

      return () =>
        clearTimeout(timer);
    },
    [
      search,
      status,
      type,
      page,
    ],
  );

  return (
    <div className="space-y-6">

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

        <div>
          <h2 className="text-xl font-semibold text-slate-950">
            Invoices
          </h2>

          <p className="mt-1 text-sm text-slate-500">
            Track billing records and their related payments and subscriptions.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={
            fetchInvoices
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
                onChange={(event) => {
                  setSearch(
                    event.target.value,
                  );

                  setPage(1);
                }}
                placeholder="Invoice number, customer, payment reference..."
                className="pl-9"
              />

            </div>

            <select
              value={status}
              onChange={(event) => {
                setStatus(
                  event.target.value,
                );

                setPage(1);
              }}
              className="h-10 rounded-md border bg-white px-3 text-sm"
            >
              <option value="">
                All statuses
              </option>

              <option value="PAID">
                Paid
              </option>

              <option value="PENDING">
                Pending
              </option>

              <option value="FAILED">
                Failed
              </option>
            </select>

            <select
              value={type}
              onChange={(event) => {
                setType(
                  event.target.value,
                );

                setPage(1);
              }}
              className="h-10 rounded-md border bg-white px-3 text-sm"
            >
              <option value="">
                All customers
              </option>

              <option value="user">
                Users
              </option>

              <option value="org">
                Organizations
              </option>
            </select>

          </div>

        </CardContent>
      </Card>

      <Card>

        <CardHeader className="flex flex-row items-center justify-between">

          <div>
            <CardTitle className="text-base">
              Billing Invoices
            </CardTitle>

            <p className="mt-1 text-xs text-slate-500">
              {data?.pagination.total || 0} invoices
            </p>
          </div>

          <FileText className="h-5 w-5 text-slate-400" />

        </CardHeader>

        <CardContent className="p-0">

          {loading ? (
            <div className="flex h-64 items-center justify-center">
              <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
            </div>
          ) : !data?.data.length ? (
            <div className="py-16 text-center text-sm text-slate-500">
              No invoices found.
            </div>
          ) : (
            <div className="overflow-x-auto">

              <table className="w-full min-w-[1050px]">

                <thead className="border-y bg-slate-50">

                  <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-500">

                    <th className="px-6 py-3">
                      Invoice
                    </th>

                    <th className="px-4 py-3">
                      Subscriber
                    </th>

                    <th className="px-4 py-3">
                      Product
                    </th>

                    <th className="px-4 py-3">
                      Plan
                    </th>

                    <th className="px-4 py-3">
                      Amount
                    </th>

                    <th className="px-4 py-3">
                      Status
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

                  {data.data.map(
                    (invoice) => (
                      <tr
                        key={invoice.id}
                        onClick={() =>
                          setSelectedInvoice(
                            invoice,
                          )
                        }
                        className="cursor-pointer hover:bg-slate-50"
                      >

                        <td className="px-6 py-4">
                          <p className="text-sm font-medium text-slate-900">
                            {invoice.invoiceNumber ||
                              'No number'}
                          </p>
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-800">
                          {getSubscriber(
                            invoice,
                          )}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-700">
                          {invoice.subscription.plan.subscriptionProduct
                            ?.name ||
                            '—'}
                        </td>

                        <td className="px-4 py-4 text-sm text-slate-700">
                          {
                            invoice.subscription.plan.name
                          }
                        </td>

                        <td className="px-4 py-4 text-sm font-semibold text-slate-900">
                          {formatCurrency(
                            invoice.amount,
                            invoice.currency,
                          )}
                        </td>

                        <td className="px-4 py-4">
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

      {data &&
        data.pagination.totalPages > 1 && (
          <div className="flex items-center justify-between">

            <p className="text-sm text-slate-500">
              Page {page} of{' '}
              {data.pagination.totalPages}
            </p>

            <div className="flex gap-2">

              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() =>
                  setPage(
                    (current) =>
                      Math.max(
                        current - 1,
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
                    (current) =>
                      current + 1,
                  )
                }
              >
                Next
                <ChevronRight className="ml-1 h-4 w-4" />
              </Button>

            </div>

          </div>
        )}

      {selectedInvoice && (
        <InvoiceDrawer
          invoice={
            selectedInvoice
          }
          onClose={() =>
            setSelectedInvoice(
              null,
            )
          }
        />
      )}

    </div>
  );
}

function InvoiceDrawer({
  invoice,
  onClose,
}: {
  invoice: BillingInvoice;
  onClose: () => void;
}) {
  return (
    <div className="fixed inset-0 z-50">

      <div
        className="absolute inset-0 bg-black/30"
        onClick={onClose}
      />

      <div className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl">

        <div className="border-b p-6">

          <div className="flex items-start justify-between gap-4">

            <div>
              <p className="text-xs font-medium uppercase text-slate-400">
                Invoice
              </p>

              <h3 className="mt-1 text-xl font-semibold text-slate-950">
                {invoice.invoiceNumber ||
                  invoice.id}
              </h3>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
            >
              Close
            </Button>

          </div>

        </div>

        <div className="space-y-6 p-6">

          <div className="grid grid-cols-2 gap-4">

            <DetailBox
              label="Amount"
              value={formatCurrency(
                invoice.amount,
                invoice.currency,
              )}
            />

            <DetailBox
              label="Status"
              value={
                invoice.status
              }
            />

            <DetailBox
              label="Created"
              value={formatDate(
                invoice.createdAt,
              )}
            />

            <DetailBox
              label="Paid"
              value={formatDate(
                invoice.paidAt,
              )}
            />

          </div>

          <div className="rounded-xl border p-4">

            <p className="text-xs font-medium uppercase text-slate-400">
              Subscriber
            </p>

            <p className="mt-2 font-medium text-slate-900">
              {getSubscriber(
                invoice,
              )}
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {invoice.subscription.user?.email ||
                invoice.subscription.org?.slug ||
                '—'}
            </p>

          </div>

          <div className="rounded-xl border p-4">

            <p className="text-xs font-medium uppercase text-slate-400">
              Subscription
            </p>

            <p className="mt-2 font-medium text-slate-900">
              {
                invoice.subscription.plan.name
              }
            </p>

            <p className="mt-1 text-sm text-slate-500">
              {invoice.subscription.plan.subscriptionProduct
                ?.name ||
                'Unassigned product'}
            </p>

          </div>

          <div>

            <h4 className="mb-3 text-sm font-semibold text-slate-900">
              Payment Attempts
            </h4>

            {invoice.payment.length === 0 ? (
              <div className="rounded-xl border border-dashed p-6 text-center text-sm text-slate-500">
                No payment attempt recorded.
              </div>
            ) : (
              <div className="space-y-3">

                {invoice.payment.map(
                  (payment) => (
                    <div
                      key={payment.id}
                      className="rounded-xl border p-4"
                    >

                      <div className="flex items-start justify-between gap-3">

                        <div>
                          <p className="font-mono text-sm font-medium text-slate-900">
                            {
                              payment.reference
                            }
                          </p>

                          <p className="mt-1 text-xs text-slate-500">
                            {
                              payment.method
                            }
                          </p>
                        </div>

                        <Badge variant="outline">
                          {
                            payment.status
                          }
                        </Badge>

                      </div>

                      <p className="mt-3 text-sm font-semibold text-slate-900">
                        {formatCurrency(
                          payment.amount,
                        )}
                      </p>

                    </div>
                  ),
                )}

              </div>
            )}

          </div>

        </div>

      </div>

    </div>
  );
}

function DetailBox({
  label,
  value,
}: {
  label: string;
  value:
    | string
    | number;
}) {
  return (
    <div className="rounded-xl border bg-slate-50 p-4">

      <p className="text-xs text-slate-500">
        {label}
      </p>

      <p className="mt-2 font-semibold text-slate-950">
        {value}
      </p>

    </div>
  );
}
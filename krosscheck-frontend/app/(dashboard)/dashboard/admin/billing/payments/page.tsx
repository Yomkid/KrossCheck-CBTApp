'use client';

import {
    useEffect,
    useState,
} from 'react';

import {
    ChevronLeft,
    ChevronRight,
    CreditCard,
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
    BillingPaymentWithRelations,
    PaginatedBillingPayments,
} from '@/types/billing';

function money(
    value: number | string,
) {
    return new Intl.NumberFormat(
        'en-NG',
        {
            style: 'currency',
            currency: 'NGN',
            minimumFractionDigits: 0,
        },
    ).format(
        Number(value) || 0,
    );
}

function date(
    value?: string | null,
) {
    if (!value) return '—';

    return new Date(
        value,
    ).toLocaleString(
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

function customer(
    payment:
        BillingPaymentWithRelations,
) {
    const subscription =
        payment.invoice.subscription;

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

function paymentStatusClass(
    status: string,
) {
    switch (
    status.toUpperCase()
    ) {
        case 'COMPLETED':
            return 'border-emerald-200 bg-emerald-50 text-emerald-700';

        case 'PENDING':
            return 'border-amber-200 bg-amber-50 text-amber-700';

        case 'FAILED':
            return 'border-rose-200 bg-rose-50 text-rose-700';

        default:
            return 'border-slate-200 bg-slate-50 text-slate-600';
    }
}

export default function PaymentsPage() {
    const [
        data,
        setData,
    ] =
        useState<PaginatedBillingPayments | null>(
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
        selectedPayment,
        setSelectedPayment,
    ] =
        useState<BillingPaymentWithRelations | null>(
            null,
        );

    const fetchPayments =
        async () => {
            setLoading(true);

            try {
                const result =
                    await billingService.getPayments({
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
                    'Failed to load payments:',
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
                    fetchPayments,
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
                        Payments
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Inspect payment attempts, references and subscription activation.
                    </p>
                </div>

                <Button
                    variant="outline"
                    onClick={
                        fetchPayments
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
                                placeholder="Payment reference, invoice, customer..."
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

                            <option value="COMPLETED">
                                Completed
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
                            Payment Transactions
                        </CardTitle>

                        <p className="mt-1 text-xs text-slate-500">
                            {data?.pagination.total || 0} payment records
                        </p>
                    </div>

                    <CreditCard className="h-5 w-5 text-slate-400" />

                </CardHeader>

                <CardContent className="p-0">

                    {loading ? (
                        <div className="flex h-64 items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                        </div>
                    ) : !data?.data.length ? (
                        <div className="py-16 text-center text-sm text-slate-500">
                            No payments found.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[1100px]">

                                <thead className="border-y bg-slate-50">

                                    <tr className="text-left text-xs font-medium uppercase tracking-wide text-slate-500">

                                        <th className="px-6 py-3">
                                            Reference
                                        </th>

                                        <th className="px-4 py-3">
                                            Customer
                                        </th>

                                        <th className="px-4 py-3">
                                            Invoice
                                        </th>

                                        <th className="px-4 py-3">
                                            Product
                                        </th>

                                        <th className="px-4 py-3">
                                            Plan
                                        </th>

                                        <th className="px-4 py-3">
                                            Method
                                        </th>

                                        <th className="px-4 py-3">
                                            Amount
                                        </th>

                                        <th className="px-4 py-3">
                                            Status
                                        </th>

                                        <th className="px-4 py-3">
                                            Date
                                        </th>

                                    </tr>

                                </thead>

                                <tbody className="divide-y">

                                    {data.data.map(
                                        (payment) => (
                                            <tr
                                                key={payment.id}
                                                onClick={() =>
                                                    setSelectedPayment(
                                                        payment,
                                                    )
                                                }
                                                className="cursor-pointer hover:bg-slate-50"
                                            >

                                                <td className="px-6 py-4 font-mono text-xs font-medium text-slate-800">
                                                    {
                                                        payment.reference
                                                    }
                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-800">
                                                    {customer(
                                                        payment,
                                                    )}
                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-700">
                                                    {payment.invoice.invoiceNumber ||
                                                        '—'}
                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-700">
                                                    {payment.invoice.subscription.plan.subscriptionProduct
                                                        ?.name ||
                                                        '—'}
                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-700">
                                                    {
                                                        payment.invoice.subscription.plan.name
                                                    }
                                                </td>

                                                <td className="px-4 py-4 text-sm uppercase text-slate-600">
                                                    {
                                                        payment.method
                                                    }
                                                </td>

                                                <td className="px-4 py-4 text-sm font-semibold text-slate-950">
                                                    {money(
                                                        payment.amount,
                                                    )}
                                                </td>

                                                <td className="px-4 py-4">

                                                    <Badge
                                                        variant="outline"
                                                        className={paymentStatusClass(
                                                            payment.status,
                                                        )}
                                                    >
                                                        {
                                                            payment.status
                                                        }
                                                    </Badge>

                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-500">
                                                    {date(
                                                        payment.createdAt,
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

                        <span className="text-sm text-slate-500">
                            Page {page} of{' '}
                            {
                                data.pagination.totalPages
                            }
                        </span>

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

            {selectedPayment && (
                <PaymentDrawer
                    payment={
                        selectedPayment
                    }
                    onClose={() =>
                        setSelectedPayment(
                            null,
                        )
                    }
                />
            )}

        </div>
    );
}

function PaymentDrawer({
    payment,
    onClose,
}: {
    payment:
    BillingPaymentWithRelations;

    onClose: () => void;
}) {
    const subscription =
        payment.invoice.subscription;

    return (
        <div className="fixed inset-0 z-50">

            <div
                className="absolute inset-0 bg-black/30"
                onClick={onClose}
            />

            <div className="absolute right-0 top-0 h-full w-full max-w-xl overflow-y-auto bg-white shadow-xl">

                <div className="border-b p-6">

                    <div className="flex items-start justify-between gap-3">

                        <div>

                            <p className="text-xs uppercase text-slate-400">
                                Payment
                            </p>

                            <h3 className="mt-1 break-all font-mono text-lg font-semibold text-slate-950">
                                {
                                    payment.reference
                                }
                            </h3>

                        </div>

                        <Button
                            variant="ghost"
                            onClick={onClose}
                        >
                            Close
                        </Button>

                    </div>

                </div>

                <div className="space-y-6 p-6">

                    <div className="grid grid-cols-2 gap-4">

                        <PaymentDetail
                            label="Amount"
                            value={money(
                                payment.amount,
                            )}
                        />

                        <PaymentDetail
                            label="Status"
                            value={
                                payment.status
                            }
                        />

                        <PaymentDetail
                            label="Method"
                            value={
                                payment.method
                            }
                        />

                        <PaymentDetail
                            label="Paid"
                            value={date(
                                payment.paidAt,
                            )}
                        />

                    </div>

                    <div className="rounded-xl border p-4">

                        <p className="text-xs uppercase text-slate-400">
                            Invoice
                        </p>

                        <p className="mt-2 font-medium text-slate-900">
                            {payment.invoice.invoiceNumber ||
                                payment.invoice.id}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            Invoice status:{' '}
                            {
                                payment.invoice.status
                            }
                        </p>

                    </div>

                    <div className="rounded-xl border p-4">

                        <p className="text-xs uppercase text-slate-400">
                            Customer
                        </p>

                        <p className="mt-2 font-medium text-slate-900">
                            {customer(
                                payment,
                            )}
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            {subscription.user?.email ||
                                subscription.org?.slug ||
                                '—'}
                        </p>

                    </div>

                    <div className="rounded-xl border p-4">

                        <p className="text-xs uppercase text-slate-400">
                            Subscription
                        </p>

                        <p className="mt-2 font-medium text-slate-900">
                            {
                                subscription.plan.name
                            }
                        </p>

                        <p className="mt-1 text-sm text-slate-500">
                            {
                                subscription.status
                            }
                            {' · '}
                            {subscription.plan.subscriptionProduct
                                ?.name ||
                                'No product'}
                        </p>

                    </div>

                    <div className="rounded-xl border bg-slate-50 p-4">

                        <p className="text-xs uppercase text-slate-400">
                            Payment timeline
                        </p>

                        <div className="mt-3 space-y-3 text-sm">

                            <div className="flex justify-between gap-3">
                                <span className="text-slate-500">
                                    Created
                                </span>

                                <span className="text-slate-900">
                                    {date(
                                        payment.createdAt,
                                    )}
                                </span>
                            </div>

                            <div className="flex justify-between gap-3">
                                <span className="text-slate-500">
                                    Processed
                                </span>

                                <span className="text-slate-900">
                                    {date(
                                        payment.processedAt,
                                    )}
                                </span>
                            </div>

                            <div className="flex justify-between gap-3">
                                <span className="text-slate-500">
                                    Paid
                                </span>

                                <span className="text-slate-900">
                                    {date(
                                        payment.paidAt,
                                    )}
                                </span>
                            </div>

                        </div>

                    </div>

                </div>

            </div>

        </div>
    );
}

function PaymentDetail({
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
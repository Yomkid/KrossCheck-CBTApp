'use client';

import {
    useEffect,
    useState,
} from 'react';

import { useRouter } from 'next/navigation';

import {
    CalendarClock,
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
    BillingSubscriptionSummary,
    PaginatedBillingSubscriptions,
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

function getCustomer(
    subscription:
        BillingSubscriptionSummary,
) {
    if (
        subscription.user
    ) {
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

function getStatusClass(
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

        case 'PAST_DUE':
            return 'border-orange-200 bg-orange-50 text-orange-700';

        case 'CANCELED':
        case 'CANCELLED':
            return 'border-rose-200 bg-rose-50 text-rose-700';

        default:
            return '';
    }
}

function SubscriptionActions({
    subscription,
    onChanged,
}: {
    subscription:
    BillingSubscriptionSummary;

    onChanged:
    () => Promise<void>;
}) {
    const [
        busy,
        setBusy,
    ] =
        useState(false);

    const handleCancel =
        async () => {
            const confirmed =
                window.confirm(
                    `Cancel ${subscription.plan.name} for this subscriber immediately?`,
                );

            if (!confirmed) {
                return;
            }

            const reason =
                window.prompt(
                    'Reason for cancellation:',
                ) || undefined;

            setBusy(true);

            try {
                await billingService.cancelSubscription(
                    subscription.id,
                    reason,
                );

                await onChanged();
            } catch (error: any) {
                console.error(
                    error,
                );

                alert(
                    error?.response?.data
                        ?.message ||
                    error?.message ||
                    'Failed to cancel subscription',
                );
            } finally {
                setBusy(false);
            }
        };

    const handleExtend =
        async () => {
            const rawDays =
                window.prompt(
                    'How many days should this subscription be extended?',
                    '30',
                );

            if (!rawDays) {
                return;
            }

            const days =
                Number(rawDays);

            if (
                !Number.isInteger(
                    days,
                ) ||
                days < 1
            ) {
                alert(
                    'Please enter a valid number of days.',
                );

                return;
            }

            const reason =
                window.prompt(
                    'Reason for extension:',
                ) || undefined;

            setBusy(true);

            try {
                await billingService.extendSubscription(
                    subscription.id,
                    days,
                    reason,
                );

                await onChanged();
            } catch (error: any) {
                console.error(
                    error,
                );

                alert(
                    error?.response?.data
                        ?.message ||
                    error?.message ||
                    'Failed to extend subscription',
                );
            } finally {
                setBusy(false);
            }
        };

    const handleReconcile =
        async () => {
            const confirmed =
                window.confirm(
                    'Reconcile this subscription using its existing paid invoice/payment record?',
                );

            if (!confirmed) {
                return;
            }

            const reason =
                window.prompt(
                    'Reason for reconciliation:',
                    'Payment received but subscription access was not activated',
                ) || undefined;

            setBusy(true);

            try {
                await billingService.reconcileSubscription(
                    subscription.id,
                    reason,
                );

                await onChanged();
            } catch (error: any) {
                console.error(
                    error,
                );

                alert(
                    error?.response?.data
                        ?.message ||
                    error?.message ||
                    'Failed to reconcile subscription',
                );
            } finally {
                setBusy(false);
            }
        };

    return (
        <div className="flex items-center justify-end gap-2">

            {(subscription.status ===
                'ACTIVE' ||
                subscription.status ===
                'EXPIRED' ||
                subscription.status ===
                'PAST_DUE') && (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={
                            handleExtend
                        }
                    >
                        Extend
                    </Button>
                )}

            {subscription.status !==
                'ACTIVE' && (
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        onClick={
                            handleReconcile
                        }
                    >
                        Reconcile
                    </Button>
                )}

            {subscription.status !==
                'CANCELED' &&
                subscription.status !==
                'EXPIRED' && (
                    <Button
                        variant="destructive"
                        size="sm"
                        disabled={busy}
                        onClick={
                            handleCancel
                        }
                    >
                        Cancel
                    </Button>
                )}

        </div>
    );
}

export default function SubscriptionsPage() {
    const [
        data,
        setData,
    ] =
        useState<PaginatedBillingSubscriptions | null>(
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

    const router =
        useRouter();

    const [
        type,
        setType,
    ] =
        useState('');

    const [
        expiringSoon,
        setExpiringSoon,
    ] =
        useState(false);

    const [
        page,
        setPage,
    ] =
        useState(1);

    const fetchSubscriptions =
        async () => {
            setLoading(true);

            try {
                const result =
                    await billingService.getAdminSubscriptions({
                        search:
                            search || undefined,

                        status:
                            status || undefined,

                        type:
                            type
                                ? (type as 'user' | 'org')
                                : undefined,

                        expiringSoon:
                            expiringSoon ||
                            undefined,

                        page,

                        limit: 20,
                    });

                setData(result);
            } catch (error) {
                console.error(
                    'Failed to fetch subscriptions:',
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
                        fetchSubscriptions();
                    },
                    300,
                );

            return () =>
                clearTimeout(timer);
        },
        [
            search,
            status,
            type,
            expiringSoon,
            page,
        ],
    );

    return (
        <div className="space-y-6">

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                <div>

                    <h2 className="text-xl font-semibold text-slate-950">
                        Subscriptions
                    </h2>

                    <p className="mt-1 text-sm text-slate-500">
                        Monitor active, pending, expired and expiring subscriptions.
                    </p>

                </div>

                <Button
                    variant="outline"
                    onClick={
                        fetchSubscriptions
                    }
                >
                    <RefreshCw className="mr-2 h-4 w-4" />

                    Refresh
                </Button>

            </div>

            <Card>

                <CardContent className="p-4">

                    <div className="grid gap-3 lg:grid-cols-[1fr_170px_170px_auto]">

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
                                placeholder="Search customer, plan, sector..."
                                className="pl-9"
                            />

                        </div>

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
                                All owners
                            </option>

                            <option value="user">
                                Users
                            </option>

                            <option value="org">
                                Organizations
                            </option>
                        </select>

                        <Button
                            variant={
                                expiringSoon
                                    ? 'default'
                                    : 'outline'
                            }
                            onClick={() => {
                                setExpiringSoon(
                                    (prev) =>
                                        !prev,
                                );

                                setPage(1);
                            }}
                        >
                            <CalendarClock className="mr-2 h-4 w-4" />

                            Expiring Soon
                        </Button>

                    </div>

                </CardContent>

            </Card>

            <Card>

                <CardHeader className="flex flex-row items-center justify-between">

                    <div>

                        <CardTitle className="text-base">
                            All Subscriptions
                        </CardTitle>

                        <p className="mt-1 text-xs text-slate-500">
                            {data?.pagination.total || 0} subscriptions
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
                        <div className="py-16 text-center">

                            <CreditCard className="mx-auto h-9 w-9 text-slate-300" />

                            <p className="mt-3 text-sm font-medium text-slate-700">
                                No subscriptions found
                            </p>

                        </div>
                    ) : (
                        <div className="overflow-x-auto">

                            <table className="w-full min-w-[1100px]">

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

                                        <th className="px-4 py-3 text-right">
                                            Actions
                                        </th>

                                    </tr>

                                </thead>

                                <tbody className="divide-y">

                                    {data.data.map(
                                        (subscription) => (
                                            <tr
                                                key={subscription.id}
                                                onClick={() =>
                                                    router.push(
                                                        `/dashboard/admin/billing/subscriptions/${subscription.id}`,
                                                    )
                                                }
                                                className="cursor-pointer hover:bg-slate-50"
                                            >

                                                <td className="px-6 py-4">

                                                    <p className="text-sm font-medium text-slate-900">
                                                        {getCustomer(
                                                            subscription,
                                                        )}
                                                    </p>

                                                    <p className="mt-0.5 text-xs text-slate-500">
                                                        {subscription.orgId
                                                            ? 'Organization'
                                                            : 'User'}
                                                    </p>

                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-700">

                                                    {subscription.plan.subscriptionProduct
                                                        ?.name ||
                                                        '—'}

                                                </td>

                                                <td className="px-4 py-4">

                                                    <p className="text-sm font-medium text-slate-900">
                                                        {
                                                            subscription.plan.name
                                                        }
                                                    </p>

                                                    <p className="mt-0.5 text-xs font-mono text-slate-400">
                                                        {
                                                            subscription.plan.code
                                                        }
                                                    </p>

                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-700">

                                                    {subscription.sector?.name ||
                                                        subscription.resourceType ||
                                                        'General'}

                                                </td>

                                                <td className="px-4 py-4 text-sm font-semibold text-slate-900">

                                                    {formatCurrency(
                                                        subscription.plan.price,
                                                    )}

                                                </td>

                                                <td className="px-4 py-4">

                                                    <Badge
                                                        variant="outline"
                                                        className={getStatusClass(
                                                            subscription.status,
                                                        )}
                                                    >
                                                        {
                                                            subscription.status
                                                        }
                                                    </Badge>

                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-500">

                                                    {formatDate(
                                                        subscription.startDate,
                                                    )}

                                                </td>

                                                <td className="px-4 py-4 text-sm text-slate-500">

                                                    {formatDate(
                                                        subscription.endDate,
                                                    )}

                                                </td>

                                                <td
                                                    className="px-4 py-4 text-right"
                                                    onClick={(event) =>
                                                        event.stopPropagation()
                                                    }
                                                >
                                                    <SubscriptionActions
                                                        subscription={
                                                            subscription
                                                        }
                                                        onChanged={
                                                            fetchSubscriptions
                                                        }
                                                    />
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

        </div>
    );
}
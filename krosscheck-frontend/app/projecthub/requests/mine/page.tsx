// /src/app/projecthub/requests/mine/page.tsx

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Briefcase, ChevronRight, X } from 'lucide-react'
import { Button } from '@/components/system/button'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import { formatCurrency, timeAgo } from '@/lib/utils/projecthub'
import type { HubRequest, RequestStatus } from '@/lib/services/projecthub.service'

const STATUS_TABS: { id: RequestStatus | 'ALL'; label: string }[] = [
    { id: 'ALL', label: 'All' },
    { id: 'OPEN', label: 'Open' },
    { id: 'ASSIGNED', label: 'Assigned' },
    { id: 'IN_PROGRESS', label: 'In progress' },
    { id: 'COMPLETED', label: 'Completed' },
    { id: 'CANCELLED', label: 'Cancelled' },
]

const STATUS_COLORS: Record<string, string> = {
    OPEN: 'bg-blue-100 text-blue-700',
    ASSIGNED: 'bg-amber-100 text-amber-700',
    IN_PROGRESS: 'bg-violet-100 text-violet-700',
    COMPLETED: 'bg-emerald-100 text-emerald-700',
    CANCELLED: 'bg-rose-100 text-rose-700',
    EXPIRED: 'bg-muted text-muted-foreground',
}

export default function MyRequestsPage() {
    const [requests, setRequests] = useState<HubRequest[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [activeTab, setActiveTab] = useState<RequestStatus | 'ALL'>('ALL')
    const [cancellingId, setCancellingId] = useState<string | null>(null)

    const fetchRequests = () => {
        setLoading(true)
        projecthubService.requests
            .getMine(activeTab === 'ALL' ? undefined : activeTab)
            .then(setRequests)
            .catch((err) => setError(err.response?.data?.message || 'Failed to load requests'))
            .finally(() => setLoading(false))
    }

    useEffect(() => {
        fetchRequests()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTab])

    const handleCancel = async (id: string) => {
        try {
            setCancellingId(id)
            await projecthubService.requests.cancel(id)
            fetchRequests()
        } catch (err: any) {
            setError(err.response?.data?.message || 'Failed to cancel request')
        } finally {
            setCancellingId(null)
        }
    }

    return (
        <div className="mx-auto w-full max-w-4xl pb-10">
            <div className="mb-5 flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold text-foreground">My requests</h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Custom project requests you've posted for creators to bid on
                    </p>
                </div>
                <Button asChild className="rounded-full">
                    <Link href="/projecthub/requests/new">Post a request</Link>
                </Button>
            </div>

            <div className="mb-5 flex flex-wrap gap-2">
                {STATUS_TABS.map((tab) => (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                            activeTab === tab.id
                                ? 'border-primary bg-primary text-primary-foreground'
                                : 'border-border bg-card text-muted-foreground hover:text-foreground'
                        }`}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-24 animate-pulse rounded-xl border bg-muted/40" />
                    ))}
                </div>
            ) : error ? (
                <p className="text-sm text-destructive">{error}</p>
            ) : requests.length === 0 ? (
                <EmptyState
                    icon={Briefcase}
                    title="No requests yet"
                    description="Post a request to get bids from verified creators."
                />
            ) : (
                <div className="space-y-3">
                    {requests.map((req) => (
                        <div key={req.id} className="rounded-xl border bg-card p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 flex-1">
                                    <Link
                                        href={`/projecthub/requests/${req.id}`}
                                        className="text-sm font-semibold text-foreground hover:text-primary"
                                    >
                                        {req.title}
                                    </Link>
                                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                        {req.description}
                                    </p>
                                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                                        <span>{formatCurrency(req.budget)} budget</span>
                                        <span>·</span>
                                        <span>{req._count?.bids ?? 0} bids</span>
                                        <span>·</span>
                                        <span>Posted {timeAgo(req.createdAt)}</span>
                                    </div>
                                </div>
                                <div className="flex flex-shrink-0 flex-col items-end gap-2">
                                    <span
                                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${STATUS_COLORS[req.status] ?? 'bg-muted text-muted-foreground'}`}
                                    >
                                        {req.status.replace('_', ' ')}
                                    </span>
                                    {req.status === 'OPEN' && (
                                        <button
                                            onClick={() => handleCancel(req.id)}
                                            disabled={cancellingId === req.id}
                                            className="flex items-center gap-1 text-[11px] font-medium text-destructive hover:underline disabled:opacity-50"
                                        >
                                            {cancellingId === req.id ? (
                                                <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                                <X className="h-3 w-3" />
                                            )}
                                            Cancel
                                        </button>
                                    )}
                                </div>
                            </div>
                            <Link
                                href={`/projecthub/requests/${req.id}`}
                                className="mt-3 flex items-center gap-0.5 text-xs font-medium text-primary hover:underline"
                            >
                                View bids <ChevronRight className="h-3.5 w-3.5" />
                            </Link>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
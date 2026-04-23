// app/dashboard/crosscheck/history/page.tsx

'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
    History, CheckCircle2, AlertTriangle, XCircle,
    ArrowRight, Plus, Search, RefreshCw, TrendingUp,
    GraduationCap, School, CalendarDays,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { useAdminHistory } from '@/hooks/use-crosscheck'
import type { EligibilityStatus, CrosscheckRequest } from '@/lib/services/crosscheck.service'

// ── Status helpers ────────────────────────────────────────────
const STATUS_CONFIG = {
    eligible: {
        icon: CheckCircle2,
        badge: (
            <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 gap-1 hover:bg-emerald-100 shrink-0">
                <CheckCircle2 className="h-3 w-3" />Eligible
            </Badge>
        ),
        border: 'border-l-emerald-400',
    },
    partial: {
        icon: AlertTriangle,
        badge: (
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 gap-1 hover:bg-amber-100 shrink-0">
                <AlertTriangle className="h-3 w-3" />Partial
            </Badge>
        ),
        border: 'border-l-amber-400',
    },
    not_eligible: {
        icon: XCircle,
        badge: (
            <Badge className="bg-red-100 text-red-700 border-red-200 gap-1 hover:bg-red-100 shrink-0">
                <XCircle className="h-3 w-3" />Not Eligible
            </Badge>
        ),
        border: 'border-l-red-400',
    },
}

// ── History Card ──────────────────────────────────────────────
function HistoryCard({ item }: { item: CrosscheckRequest }) {
    const status = item.eligibilityStatus as EligibilityStatus
    const cfg = STATUS_CONFIG[status] ?? STATUS_CONFIG.not_eligible

    return (
        <Link href={`/dashboard/crosscheck/result/${item.id}`}>
            <Card className={`border-l-4 hover:shadow-md transition-all cursor-pointer ${cfg.border}`}>
                <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                        {/* Left content */}
                        <div className="flex-1 min-w-0 space-y-2">
                            {/* Course */}
                            <div className="flex items-center gap-2 flex-wrap">
                                <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
                                <p className="font-semibold text-sm truncate">
                                    {item.course?.name ?? item.courseId}
                                </p>
                                {item.course?.category && (
                                    <Badge variant="outline" className="text-xs">{item.course.category}</Badge>
                                )}
                            </div>

                            {/* School */}
                            <div className="flex items-center gap-2">
                                <School className="h-4 w-4 text-muted-foreground shrink-0" />
                                <p className="text-sm text-muted-foreground">
                                    {item.school?.name ?? 'General cutoffs only'}
                                </p>
                            </div>

                            {/* Bottom row */}
                            <div className="flex items-center gap-4 flex-wrap">
                                {item.finalCutoff !== null && (
                                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                        <TrendingUp className="h-3.5 w-3.5" />
                                        Cutoff: <span className="font-medium text-foreground ml-1">{item.finalCutoff}</span>
                                    </div>
                                )}
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                    <CalendarDays className="h-3.5 w-3.5" />
                                    {new Date(item.createdAt).toLocaleDateString('en-NG', {
                                        day: 'numeric', month: 'short', year: 'numeric',
                                    })}
                                </div>
                            </div>
                        </div>

                        {/* Right — status + arrow */}
                        <div className="flex flex-col items-end gap-2 shrink-0">
                            {cfg.badge}
                            <ArrowRight className="h-4 w-4 text-muted-foreground mt-1" />
                        </div>
                    </div>
                </CardContent>
            </Card>
        </Link>
    )
}

// ── Empty state ───────────────────────────────────────────────
function EmptyState() {
    return (
        <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="p-4 rounded-2xl bg-muted mb-4">
                <History className="h-8 w-8 text-muted-foreground" />
            </div>
            <h3 className="font-semibold mb-1">No checks yet</h3>
            <p className="text-sm text-muted-foreground mb-6 max-w-xs">
                You haven't run any eligibility checks yet. Start now to see if you qualify.
            </p>
            <Button asChild>
                <Link href="/dashboard/crosscheck/check">
                    <Plus className="h-4 w-4 mr-2" />Start Your First Check
                </Link>
            </Button>
        </div>
    )
}

// ── Main Page ─────────────────────────────────────────────────
export default function UserHistoryPage() {
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [page, setPage] = useState(1)

    // NOTE: In production, use a user-scoped endpoint.
    // This hook uses the admin history endpoint — swap for
    // a user-specific one (e.g. /dashboard/crosscheck/my-history) if available.
    const { data, loading, refetch } = useAdminHistory({
        search,
        status: statusFilter === 'all' ? undefined : statusFilter,
        page,
        limit: 10,
    })

    const total = data?.pagination.total ?? 0
    const pages = data?.pagination.pages ?? 1

    // Stats from current data
    const items = data?.items ?? []
    const eligibleCount = items.filter(i => i.eligibilityStatus === 'eligible').length
    const partialCount = items.filter(i => i.eligibilityStatus === 'partial').length
    const failedCount = items.filter(i => i.eligibilityStatus === 'not_eligible').length

    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-2xl mx-auto space-y-6">

                {/* Header */}
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">My Checks</h1>
                        <p className="text-muted-foreground text-sm mt-0.5">
                            All your eligibility checks in one place
                        </p>
                    </div>
                    <Button asChild>
                        <Link href="/dashboard/crosscheck/check">
                            <Plus className="h-4 w-4 mr-2" />New Check
                        </Link>
                    </Button>
                </div>

                {/* Quick stats (only when data loaded) */}
                {!loading && items.length > 0 && (
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { label: 'Eligible', count: eligibleCount, color: 'text-emerald-600', bg: 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-200' },
                            { label: 'Partial', count: partialCount, color: 'text-amber-600', bg: 'bg-amber-50 dark:bg-amber-950/20 border-amber-200' },
                            { label: 'Not Eligible', count: failedCount, color: 'text-red-600', bg: 'bg-red-50 dark:bg-red-950/20 border-red-200' },
                        ].map(s => (
                            <div key={s.label} className={`rounded-xl border p-3 text-center ${s.bg}`}>
                                <p className={`text-2xl font-bold tabular-nums ${s.color}`}>{s.count}</p>
                                <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
                            </div>
                        ))}
                    </div>
                )}

                {/* Filters */}
                <div className="flex gap-3">
                    <div className="relative flex-1">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder="Search by course or school..."
                            className="pl-9"
                            value={search}
                            onChange={e => { setSearch(e.target.value); setPage(1) }}
                        />
                    </div>
                    <Select value={statusFilter} onValueChange={v => { setStatusFilter(v); setPage(1) }}>
                        <SelectTrigger className="w-40">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All Status</SelectItem>
                            <SelectItem value="eligible">Eligible</SelectItem>
                            <SelectItem value="partial">Partial</SelectItem>
                            <SelectItem value="not_eligible">Not Eligible</SelectItem>
                        </SelectContent>
                    </Select>
                    <Button variant="outline" size="icon" onClick={() => refetch()}>
                        <RefreshCw className="h-4 w-4" />
                    </Button>
                </div>

                {/* Results */}
                {loading ? (
                    <div className="space-y-3">
                        {[...Array(4)].map((_, i) => (
                            <Card key={i} className="border-l-4 border-l-muted">
                                <CardContent className="p-5">
                                    <div className="flex items-start gap-4">
                                        <div className="flex-1 space-y-2">
                                            <Skeleton className="h-4 w-48" />
                                            <Skeleton className="h-4 w-32" />
                                            <Skeleton className="h-3 w-40" />
                                        </div>
                                        <div className="flex flex-col items-end gap-2">
                                            <Skeleton className="h-6 w-20 rounded-full" />
                                            <Skeleton className="h-4 w-4 rounded" />
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : !items.length ? (
                    <EmptyState />
                ) : (
                    <div className="space-y-3">
                        {items.map(item => (
                            <HistoryCard key={item.id} item={item} />
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {pages > 1 && (
                    <div className="flex items-center justify-center gap-2 pt-2">
                        <Button
                            variant="outline" size="sm"
                            disabled={page === 1}
                            onClick={() => setPage(p => p - 1)}
                        >
                            Previous
                        </Button>
                        <span className="text-sm text-muted-foreground px-2">
                            {page} / {pages}
                        </span>
                        <Button
                            variant="outline" size="sm"
                            disabled={page === pages}
                            onClick={() => setPage(p => p + 1)}
                        >
                            Next
                        </Button>
                    </div>
                )}

                {/* Footer note */}
                {!loading && total > 0 && (
                    <p className="text-center text-xs text-muted-foreground">
                        {total} total check{total !== 1 ? 's' : ''}
                    </p>
                )}
            </div>
        </div>
    )
}
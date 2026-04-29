'use client'

import { useState } from 'react'
import { useCrosscheckHistory } from '@/hooks/use-crosscheck'
import { EligibilityBadge } from '@/components/crosscheck/status-badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Separator } from '@/components/system/separator'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetDescription,
} from '@/components/system/sheet'
import { Badge } from '@/components/ui/badge'
import { CrosscheckRequest } from '@/lib/services/crosscheck.service'
import {
    Search,
    History,
    ArrowRight,
    CheckCircle2,
    XCircle,
    AlertTriangle,
    Building2,
    GraduationCap,
    Calendar,
    Target,
} from 'lucide-react'
import { formatDistanceToNow, format } from 'date-fns'

export default function HistoryPage() {
    const [page, setPage] = useState(1)
    const [statusFilter, setStatusFilter] = useState('')
    const [selectedItem, setSelectedItem] = useState<CrosscheckRequest | null>(null)

    const { data, isLoading } = useCrosscheckHistory({ page, limit: 20 })

    const filtered = statusFilter
        ? data?.items.filter(i => i.eligibilityStatus === statusFilter)
        : data?.items

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Crosscheck History</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        All eligibility checks performed across the platform
                    </p>
                </div>
            </div>

            {/* Filters */}
            <div className="flex gap-3 flex-wrap">
                <Select value={statusFilter || 'all'} onValueChange={(v) => setStatusFilter(v === 'all' ? '' : v)}>
                    <SelectTrigger className="w-44">
                        <SelectValue placeholder="All Statuses" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="eligible">Eligible</SelectItem>
                        <SelectItem value="partial">Partial</SelectItem>
                        <SelectItem value="not_eligible">Not Eligible</SelectItem>
                    </SelectContent>
                </Select>
            </div>

            {/* Stats Row */}
            {data && (
                <div className="grid grid-cols-3 gap-4">
                    {[
                        {
                            label: 'Eligible',
                            count: data.items.filter(i => i.eligibilityStatus === 'eligible').length,
                            icon: CheckCircle2,
                            color: 'text-emerald-600',
                            bg: 'bg-emerald-50',
                        },
                        {
                            label: 'Partial',
                            count: data.items.filter(i => i.eligibilityStatus === 'partial').length,
                            icon: AlertTriangle,
                            color: 'text-amber-600',
                            bg: 'bg-amber-50',
                        },
                        {
                            label: 'Not Eligible',
                            count: data.items.filter(i => i.eligibilityStatus === 'not_eligible').length,
                            icon: XCircle,
                            color: 'text-red-600',
                            bg: 'bg-red-50',
                        },
                    ].map((stat) => {
                        const Icon = stat.icon
                        return (
                            <Card key={stat.label}>
                                <CardContent className="p-4 flex items-center gap-3">
                                    <div className={`p-2 rounded-lg ${stat.bg}`}>
                                        <Icon className={`h-4 w-4 ${stat.color}`} />
                                    </div>
                                    <div>
                                        <p className="text-xl font-bold tabular-nums">{stat.count}</p>
                                        <p className="text-xs text-muted-foreground">{stat.label}</p>
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            )}

            {/* Table */}
            <Card>
                <CardHeader className="pb-0 px-6 pt-4">
                    <div className="grid grid-cols-[1fr_180px_140px_120px_80px_40px] gap-4 text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        <span>Course</span>
                        <span>School</span>
                        <span>JAMB Score</span>
                        <span>Status</span>
                        <span>Time</span>
                        <span />
                    </div>
                </CardHeader>
                <Separator className="mt-3" />
                <CardContent className="p-0">
                    {isLoading ? (
                        <div className="divide-y">
                            {Array.from({ length: 10 }).map((_, i) => (
                                <div key={i} className="grid grid-cols-[1fr_180px_140px_120px_80px_40px] gap-4 px-6 py-4 items-center">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-4 w-16" />
                                    <Skeleton className="h-5 w-20 rounded-full" />
                                    <Skeleton className="h-4 w-12" />
                                    <Skeleton className="h-8 w-8 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : !filtered?.length ? (
                        <div className="py-16 text-center">
                            <History className="h-8 w-8 text-muted-foreground mx-auto mb-3 opacity-40" />
                            <p className="text-muted-foreground text-sm">No crosscheck history found</p>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {filtered.map((item) => (
                                <div
                                    key={item.id}
                                    className="grid grid-cols-[1fr_180px_140px_120px_80px_40px] gap-4 px-6 py-3.5 items-center hover:bg-muted/30 transition-colors"
                                >
                                    <div className="min-w-0">
                                        <p className="text-sm font-medium truncate">{item.course?.name ?? 'Unknown Course'}</p>
                                        <p className="text-xs text-muted-foreground">{item.course?.category}</p>
                                    </div>
                                    <p className="text-sm text-muted-foreground truncate">
                                        {item.school?.name ?? <span className="italic">No school</span>}
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Cutoff: <span className="font-medium text-foreground tabular-nums">{item.finalCutoff ?? '—'}</span>
                                    </p>
                                    <EligibilityBadge status={item.eligibilityStatus} />
                                    <p className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(new Date(item.createdAt), { addSuffix: true })}
                                    </p>
                                    <Button
                                        size="icon"
                                        variant="ghost"
                                        className="h-8 w-8"
                                        onClick={() => setSelectedItem(item)}
                                    >
                                        <ArrowRight className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Pagination */}
            {data && data.pagination.pages > 1 && (
                <div className="flex items-center justify-between text-sm text-muted-foreground">
                    <span>Page {page} of {data.pagination.pages} · {data.pagination.total} total checks</span>
                    <div className="flex gap-2">
                        <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                        <Button variant="outline" size="sm" disabled={page >= data.pagination.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
                    </div>
                </div>
            )}

            {/* Detail Sheet */}
            <Sheet open={!!selectedItem} onOpenChange={(o) => !o && setSelectedItem(null)}>
                <SheetContent className="w-full sm:max-w-md overflow-y-auto">
                    {selectedItem && (
                        <>
                            <SheetHeader>
                                <SheetTitle>Crosscheck Detail</SheetTitle>
                                <SheetDescription>
                                    {format(new Date(selectedItem.createdAt), 'PPP p')}
                                </SheetDescription>
                            </SheetHeader>

                            <div className="mt-6 space-y-5">
                                {/* Status */}
                                <div className="flex items-center justify-center py-6 bg-muted/30 rounded-xl">
                                    <EligibilityBadge status={selectedItem.eligibilityStatus} />
                                </div>

                                {/* Info rows */}
                                <div className="space-y-3">
                                    <div className="flex items-center gap-3 text-sm">
                                        <GraduationCap className="h-4 w-4 text-muted-foreground shrink-0" />
                                        <div>
                                            <p className="font-medium">{selectedItem.course?.name ?? 'Unknown Course'}</p>
                                            <p className="text-xs text-muted-foreground">{selectedItem.course?.category}</p>
                                        </div>
                                    </div>
                                    {selectedItem.school && (
                                        <div className="flex items-center gap-3 text-sm">
                                            <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                                            <p className="font-medium">{selectedItem.school.name}</p>
                                        </div>
                                    )}
                                    <div className="flex items-center gap-3 text-sm">
                                        <Target className="h-4 w-4 text-muted-foreground shrink-0" />
                                        <p>Final Cutoff: <strong>{selectedItem.finalCutoff ?? 'No cutoff data'}</strong></p>
                                    </div>
                                    <div className="flex items-center gap-3 text-sm">
                                        <Calendar className="h-4 w-4 text-muted-foreground shrink-0" />
                                        <p>{format(new Date(selectedItem.createdAt), 'PPP p')}</p>
                                    </div>
                                </div>

                                {/* Fail Reasons */}
                                {selectedItem.failReasons && selectedItem.failReasons.length > 0 && (
                                    <div className="space-y-2">
                                        <p className="text-sm font-medium">Fail Reasons</p>
                                        <div className="space-y-2">
                                            {selectedItem.failReasons.map((reason) => (
                                                <div key={reason.id} className="rounded-lg bg-red-50 border border-red-100 p-3">
                                                    <div className="flex items-center gap-2 mb-1">
                                                        <XCircle className="h-3.5 w-3.5 text-red-500" />
                                                        <Badge variant="outline" className="text-xs capitalize border-red-200 text-red-700">
                                                            {reason.reasonType}
                                                        </Badge>
                                                    </div>
                                                    <p className="text-xs text-red-700 leading-relaxed">{reason.message}</p>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                )}

                                {selectedItem.eligibilityStatus === 'eligible' && (
                                    <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-4 flex gap-3">
                                        <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0 mt-0.5" />
                                        <div>
                                            <p className="text-sm font-medium text-emerald-800">All checks passed</p>
                                            <p className="text-xs text-emerald-700 mt-0.5">
                                                O'Level requirements, JAMB subjects, and cutoff score all met.
                                            </p>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </SheetContent>
            </Sheet>
        </div>
    )
}
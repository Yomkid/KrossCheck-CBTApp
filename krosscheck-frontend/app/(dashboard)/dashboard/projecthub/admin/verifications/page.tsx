// /app/projecthub/admin/verifications/page.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
    ChevronRight, ShieldCheck, CheckCircle2, XCircle,
    Eye, Loader2, AlertCircle, Clock, FileText,
    Search, Filter,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Textarea } from '@/components/system/textarea'
import { Badge } from '@/components/system/badge'
import { useAuth } from '@/contexts/AuthContext'
import { useAuthGuard } from '@/hooks/useAuthGuard'
import { projecthubService } from '@/lib/services/projecthub.service'
import { cn, timeAgo } from '@/lib/utils/projecthub'
import type { HubCreatorVerification } from '@/types/projecthub'
import { Label } from 'recharts'

const STATUS_COLORS = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    UNDER_REVIEW: 'bg-blue-50 text-blue-700 border-blue-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
}

export default function AdminVerificationsPage() {
    const router = useRouter()
    const { isLoading } = useAuth()
    const { isAuthenticated } = useAuthGuard()

    const [verifications, setVerifications] = useState<HubCreatorVerification[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [filter, setFilter] = useState<'all' | 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED'>('all')
    const [selectedVerification, setSelectedVerification] = useState<HubCreatorVerification | null>(null)
    const [reviewing, setReviewing] = useState(false)
    const [reviewNotes, setReviewNotes] = useState('')
    const [plagiarismScore, setPlagiarismScore] = useState<number | undefined>()

    // ✅ Only check authentication - backend handles permissions via PermissionsGuard
    useEffect(() => {
        if (!isLoading && !isAuthenticated) {
            router.push('/login?redirect=/projecthub/admin/verifications')
        }
    }, [isAuthenticated, isLoading, router])

    // Load verifications - backend will return 403 if no permission
    useEffect(() => {
        if (!isAuthenticated) return

        const fetchVerifications = async () => {
            try {
                setLoading(true)
                setError(null)
                const response = await projecthubService.verification.listPending({
                    page: 1,
                    limit: 50,
                })
                setVerifications(response.items)
            } catch (err: any) {
                console.error('Failed to fetch verifications:', err)
                // If 403, user doesn't have permission - redirect or show message
                if (err.response?.status === 403) {
                    router.push('/projecthub')
                    return
                }
                setError(err.response?.data?.message || 'Failed to load verifications')
            } finally {
                setLoading(false)
            }
        }

        fetchVerifications()
    }, [isAuthenticated, router])

    // Filter verifications
    const filtered = verifications.filter(v => {
        const matchesSearch = v.creator?.user?.firstName?.toLowerCase().includes(search.toLowerCase()) ||
            v.creator?.user?.lastName?.toLowerCase().includes(search.toLowerCase()) ||
            v.creator?.user?.email?.toLowerCase().includes(search.toLowerCase())
        const matchesFilter = filter === 'all' || v.status === filter
        return matchesSearch && matchesFilter
    })

    // Handle review action
    const handleReview = async (verificationId: string, status: 'APPROVED' | 'REJECTED') => {
        const creatorId = verifications.find(v => v.id === verificationId)?.creatorId
        if (!creatorId) return

        setReviewing(true)
        try {
            await projecthubService.verification.review(creatorId, {
                status,
                reviewerNotes: reviewNotes || undefined,
                plagiarismScore,
            })

            // Refresh list
            const response = await projecthubService.verification.listPending({
                page: 1,
                limit: 50,
            })
            setVerifications(response.items)
            setSelectedVerification(null)
            setReviewNotes('')
            setPlagiarismScore(undefined)
        } catch (err: any) {
            console.error('Failed to review verification:', err)
            alert(err.response?.data?.message || 'Failed to review verification')
        } finally {
            setReviewing(false)
        }
    }

    // Loading state
    if (isLoading || loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <div className="flex flex-col items-center gap-3">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                    <p className="text-sm text-muted-foreground">Loading verifications...</p>
                </div>
            </div>
        )
    }

    // Not authenticated
    if (!isAuthenticated) {
        return null
    }

    // Error state (including 403 from backend)
    if (error) {
        return (
            <div className="flex flex-col items-center justify-center py-20 text-center">
                <AlertCircle className="h-12 w-12 text-destructive mb-4" />
                <h2 className="text-lg font-semibold text-foreground mb-2">Access Denied</h2>
                <p className="text-sm text-muted-foreground">{error}</p>
                <Button asChild className="mt-4">
                    <Link href="/projecthub">Back to Marketplace</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="space-y-6">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-1 text-xs text-muted-foreground">
                <Link href="/projecthub" className="hover:text-foreground">ProjectHub</Link>
                <ChevronRight className="h-3 w-3" />
                <span className="text-foreground">Admin</span>
                <ChevronRight className="h-3 w-3" />
                <span className="text-foreground">Verifications</span>
            </nav>

            {/* Header */}
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-bold text-foreground">Creator Verifications</h1>
                    <p className="text-sm text-muted-foreground mt-0.5">
                        Review and approve creator applications
                    </p>
                </div>
                <Badge variant="outline" className="gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Admin
                </Badge>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                    { label: 'Total', value: verifications.length, color: 'text-foreground' },
                    { label: 'Pending', value: verifications.filter(v => v.status === 'PENDING').length, color: 'text-amber-600' },
                    { label: 'Under Review', value: verifications.filter(v => v.status === 'UNDER_REVIEW').length, color: 'text-blue-600' },
                    { label: 'Approved', value: verifications.filter(v => v.status === 'APPROVED').length, color: 'text-emerald-600' },
                ].map(s => (
                    <div key={s.label} className="rounded-xl border bg-card p-4">
                        <p className={cn('text-2xl font-bold', s.color)}>{s.value}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{s.label}</p>
                    </div>
                ))}
            </div>

            {/* Search & Filter */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search by name or email..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-9"
                    />
                </div>
                <div className="flex gap-2">
                    {(['all', 'PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED'] as const).map(f => (
                        <Button
                            key={f}
                            variant={filter === f ? 'default' : 'outline'}
                            size="sm"
                            onClick={() => setFilter(f)}
                            className="capitalize"
                        >
                            {f.toLowerCase()}
                        </Button>
                    ))}
                </div>
            </div>

            {/* List */}
            {filtered.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <ShieldCheck className="h-12 w-12 text-muted-foreground mb-4" />
                    <h2 className="text-lg font-semibold text-foreground mb-2">No verifications</h2>
                    <p className="text-sm text-muted-foreground">
                        {search || filter !== 'all' ? 'Try adjusting your filters.' : 'No creator applications pending.'}
                    </p>
                </div>
            ) : (
                <div className="space-y-4">
                    {filtered.map(verification => (
                        <div
                            key={verification.id}
                            className="rounded-xl border bg-card p-4 hover:border-foreground/20 transition-colors"
                        >
                            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                                {/* User info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-3">
                                        <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-muted-foreground">
                                            {verification.creator?.user?.firstName?.[0] || '?'}
                                            {verification.creator?.user?.lastName?.[0] || ''}
                                        </div>
                                        <div>
                                            <p className="text-sm font-medium text-foreground">
                                                {verification.creator?.user?.firstName} {verification.creator?.user?.lastName}
                                            </p>
                                            <p className="text-xs text-muted-foreground">
                                                {verification.creator?.user?.email}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 mt-3 text-xs text-muted-foreground">
                                        <span className="flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" />
                                            Submitted {timeAgo(verification.createdAt)}
                                        </span>
                                        <span className="flex items-center gap-1">
                                            <FileText className="h-3.5 w-3.5" />
                                            {verification.submittedSamples?.length || 0} samples
                                        </span>
                                        {verification.status === 'APPROVED' && (
                                            <span className="flex items-center gap-1 text-emerald-600">
                                                <CheckCircle2 className="h-3.5 w-3.5" />
                                                Verified
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Status & Actions */}
                                <div className="flex flex-col items-end gap-2">
                                    <Badge className={STATUS_COLORS[verification.status]}>
                                        {verification.status.replace('_', ' ')}
                                    </Badge>

                                    {verification.status === 'PENDING' || verification.status === 'UNDER_REVIEW' ? (
                                        <Button
                                            size="sm"
                                            onClick={() => setSelectedVerification(verification)}
                                        >
                                            <Eye className="h-3.5 w-3.5 mr-1.5" />
                                            Review
                                        </Button>
                                    ) : verification.status === 'APPROVED' && (
                                        <span className="text-xs text-emerald-600">✓ Verified</span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Review Modal */}
            {selectedVerification && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-background p-6 shadow-xl">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-bold text-foreground">Review Verification</h2>
                            <Button variant="ghost" size="icon" onClick={() => setSelectedVerification(null)}>
                                <XCircle className="h-5 w-5" />
                            </Button>
                        </div>

                        {/* Creator info */}
                        <div className="rounded-xl bg-muted/30 p-4 mb-4">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Creator</p>
                            <p className="font-medium text-foreground">
                                {selectedVerification.creator?.user?.firstName} {selectedVerification.creator?.user?.lastName}
                            </p>
                            <p className="text-sm text-muted-foreground">{selectedVerification.creator?.user?.email}</p>
                            <p className="text-sm text-muted-foreground mt-2">
                                Skills: {selectedVerification.creator?.skills?.join(', ')}
                            </p>
                        </div>

                        {/* Samples */}
                        <div className="mb-4">
                            <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Samples</p>
                            <div className="space-y-2">
                                {selectedVerification.submittedSamples?.map((sample, i) => (
                                    <div key={sample.id} className="flex items-center gap-3 rounded-lg border p-3">
                                        <FileText className="h-4 w-4 text-muted-foreground" />
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium text-foreground truncate">
                                                Sample #{i + 1}
                                            </p>
                                            <p className="text-xs text-muted-foreground truncate">
                                                {sample.description || 'No description'}
                                            </p>
                                        </div>
                                        <Badge variant="outline">{sample.type}</Badge>
                                        <a
                                            href={sample.fileUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-primary hover:underline"
                                        >
                                            View
                                        </a>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Review form */}
                        <div className="space-y-4">
                            <div className="space-y-1.5">
                                <Label>Reviewer Notes</Label>
                                <Textarea
                                    placeholder="Add notes about this application..."
                                    rows={3}
                                    value={reviewNotes}
                                    onChange={e => setReviewNotes(e.target.value)}
                                />
                            </div>

                            <div className="space-y-1.5">
                                <Label>Plagiarism Score (optional)</Label>
                                <Input
                                    type="number"
                                    min={0}
                                    max={100}
                                    placeholder="e.g. 5 (lower is better)"
                                    value={plagiarismScore ?? ''}
                                    onChange={e => setPlagiarismScore(e.target.value ? parseInt(e.target.value) : undefined)}
                                />
                            </div>

                            <div className="flex gap-3 pt-4 border-t">
                                <Button
                                    className="flex-1 bg-emerald-600 hover:bg-emerald-700"
                                    onClick={() => handleReview(selectedVerification.id, 'APPROVED')}
                                    disabled={reviewing}
                                >
                                    {reviewing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-2" />}
                                    Approve
                                </Button>
                                <Button
                                    className="flex-1 bg-rose-600 hover:bg-rose-700"
                                    variant="destructive"
                                    onClick={() => handleReview(selectedVerification.id, 'REJECTED')}
                                    disabled={reviewing}
                                >
                                    {reviewing ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <XCircle className="h-4 w-4 mr-2" />}
                                    Reject
                                </Button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
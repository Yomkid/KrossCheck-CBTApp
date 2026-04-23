'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    AcademicSession,
    AcademicClass,
    AcademicTerm,
    ResultSummary,
} from '@/lib/services/academic-records.service'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog'
import { useToast } from '@/components/ui/use-toast'
import {
    ChevronRight,
    RefreshCw,
    AlertCircle,
    Award,
    Play,
    Send,
    Eye,
    ArrowRight,
    CheckCircle2,
    Calculator,
} from 'lucide-react'

const STATUS_CONFIG: Record<string, { label: string; class: string }> = {
    DRAFT: { label: 'Draft', class: 'text-gray-600 bg-gray-50 border-gray-200' },
    APPROVED: { label: 'Approved', class: 'text-blue-700 bg-blue-50 border-blue-200' },
    PUBLISHED: { label: 'Published', class: 'text-green-700 bg-green-50 border-green-200' },
}

export default function ResultsPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    // ─── Context ──────────────────────────────────────────────────────────────────
    const [sessions, setSessions] = useState<AcademicSession[]>([])
    const [terms, setTerms] = useState<AcademicTerm[]>([])
    const [classes, setClasses] = useState<AcademicClass[]>([])
    const [selectedSessionId, setSelectedSessionId] = useState('')
    const [selectedTermId, setSelectedTermId] = useState('')
    const [selectedClassId, setSelectedClassId] = useState('')

    // ─── Summaries ────────────────────────────────────────────────────────────────
    const [summaries, setSummaries] = useState<ResultSummary[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState<string | null>(null)

    // ─── Actions ──────────────────────────────────────────────────────────────────
    const [computing, setComputing] = useState(false)
    const [generating, setGenerating] = useState(false)
    const [publishing, setPublishing] = useState(false)
    const [confirmPublishOpen, setConfirmPublishOpen] = useState(false)

    const base = '/dashboard/academic-records'

    // ─── Load reference data ──────────────────────────────────────────────────────
    useEffect(() => {
        if (!orgId) return
        Promise.allSettled([
            academicRecordsService.sessions.list(orgId, { take: 50 }),
            academicRecordsService.classes.list(orgId, { isActive: true, take: 100 }),
        ]).then(([s, c]) => {
            if (s.status === 'fulfilled') setSessions(s.value.items)
            if (c.status === 'fulfilled') setClasses(c.value.items)
        })
    }, [orgId])

    useEffect(() => {
        if (!orgId || !selectedSessionId) { setTerms([]); return }
        academicRecordsService.terms
            .list(orgId, selectedSessionId, { take: 10 })
            .then((d) => setTerms(d.items))
            .catch(() => { })
    }, [orgId, selectedSessionId])

    // ─── Load summaries ───────────────────────────────────────────────────────────
    const fetchSummaries = useCallback(async () => {
        if (!orgId || !selectedTermId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.results.list(orgId, {
                termId: selectedTermId,
                take: 100,
            })
            setSummaries(data.items as any)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load results')
        } finally {
            setLoading(false)
        }
    }, [orgId, selectedTermId])

    useEffect(() => {
        if (selectedTermId) fetchSummaries()
        else setSummaries([])
    }, [fetchSummaries])

    // ─── Compute results ──────────────────────────────────────────────────────────
    const handleCompute = async () => {
        if (!orgId || !selectedClassId || !selectedTermId) {
            toast({ title: 'Select a class and term first', variant: 'destructive' })
            return
        }
        setComputing(true)
        try {
            const result = await academicRecordsService.results.computeClass(orgId, {
                classId: selectedClassId,
                termId: selectedTermId,
            })
            const total = result.subjects.reduce((s, r) => s + r.computed, 0)
            toast({ title: `${total} result${total !== 1 ? 's' : ''} computed` })
            fetchSummaries()
        } catch (err: any) {
            toast({
                title: 'Compute failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setComputing(false)
        }
    }

    // ─── Generate summaries ───────────────────────────────────────────────────────
    const handleGenerate = async () => {
        if (!orgId || !selectedClassId || !selectedTermId) {
            toast({ title: 'Select a class and term first', variant: 'destructive' })
            return
        }
        setGenerating(true)
        try {
            const result = await academicRecordsService.results.generateSummaries(orgId, {
                classId: selectedClassId,
                termId: selectedTermId,
            })
            toast({ title: `${result.generated} report card${result.generated !== 1 ? 's' : ''} generated` })
            fetchSummaries()
        } catch (err: any) {
            toast({
                title: 'Generate failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setGenerating(false)
        }
    }

    // ─── Publish summaries ────────────────────────────────────────────────────────
    const handlePublish = async () => {
        if (!orgId || !selectedClassId || !selectedTermId) return
        setPublishing(true)
        try {
            const result = await academicRecordsService.results.publishSummaries(orgId, {
                classId: selectedClassId,
                termId: selectedTermId,
            })
            toast({ title: `${result.published} report card${result.published !== 1 ? 's' : ''} published` })
            setConfirmPublishOpen(false)
            fetchSummaries()
        } catch (err: any) {
            toast({
                title: 'Publish failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setPublishing(false)
        }
    }

    const publishedCount = summaries.filter((s) => (s as any).status === 'PUBLISHED').length

    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700">Academic Records</Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Results & Report Cards</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Results & Report Cards</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Compute, review and publish student report cards
                        </p>
                    </div>
                </div>
            </div>

            <div className="px-6 py-6 max-w-5xl mx-auto space-y-6">

                {/* ── Context selectors ── */}
                <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <p className="text-sm font-medium text-gray-700 mb-4">Select context</p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Session
                            </label>
                            <Select value={selectedSessionId}
                                onValueChange={(v) => { setSelectedSessionId(v); setSelectedTermId('') }}>
                                <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select session" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Term
                            </label>
                            <Select value={selectedTermId} onValueChange={setSelectedTermId}>
                                <SelectTrigger className="bg-white" disabled={!selectedSessionId}>
                                    <SelectValue placeholder="Select term" />
                                </SelectTrigger>
                                <SelectContent>
                                    {terms.map((t) => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Class
                            </label>
                            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
                                <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select class" />
                                </SelectTrigger>
                                <SelectContent>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}{c.section ? ` (${c.section})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* ── Workflow actions ── */}
                {selectedClassId && selectedTermId && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {/* Step 1 */}
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                                    1
                                </div>
                                <p className="text-sm font-semibold text-gray-900">Compute results</p>
                            </div>
                            <p className="text-xs text-gray-500 mb-4">
                                Calculate total scores, grades and positions for all subjects in this class.
                            </p>
                            <Button
                                onClick={handleCompute}
                                disabled={computing}
                                variant="outline"
                                className="w-full gap-2"
                            >
                                {computing
                                    ? <RefreshCw size={14} className="animate-spin" />
                                    : <Calculator size={14} />}
                                Compute now
                            </Button>
                        </div>

                        {/* Step 2 */}
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                            <div className="flex items-center gap-2 mb-2">
                                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center text-xs font-semibold">
                                    2
                                </div>
                                <p className="text-sm font-semibold text-gray-900">Generate report cards</p>
                            </div>
                            <p className="text-xs text-gray-500 mb-4">
                                Compile individual report cards with overall averages and class positions.
                            </p>
                            <Button
                                onClick={handleGenerate}
                                disabled={generating}
                                variant="outline"
                                className="w-full gap-2"
                            >
                                {generating
                                    ? <RefreshCw size={14} className="animate-spin" />
                                    : <Play size={14} />}
                                Generate cards
                            </Button>
                        </div>

                        {/* Step 3 */}
                        <div className={`border rounded-xl p-5 ${publishedCount > 0
                                ? 'bg-green-50 border-green-200'
                                : 'bg-white border-gray-200'
                            }`}>
                            <div className="flex items-center gap-2 mb-2">
                                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-semibold ${publishedCount > 0
                                        ? 'bg-green-200 text-green-800'
                                        : 'bg-blue-100 text-blue-700'
                                    }`}>
                                    3
                                </div>
                                <p className="text-sm font-semibold text-gray-900">Publish results</p>
                            </div>
                            <p className="text-xs text-gray-500 mb-4">
                                {publishedCount > 0
                                    ? `${publishedCount} card${publishedCount !== 1 ? 's' : ''} already published. Students can now view their results.`
                                    : 'Make report cards visible to students. This cannot be undone easily.'}
                            </p>
                            <Button
                                onClick={() => setConfirmPublishOpen(true)}
                                disabled={summaries.length === 0}
                                className={`w-full gap-2 ${publishedCount > 0
                                        ? 'bg-green-600 hover:bg-green-700'
                                        : 'bg-blue-600 hover:bg-blue-700'
                                    }`}
                            >
                                <Send size={14} />
                                {publishedCount > 0 ? 'Publish remaining' : 'Publish all'}
                            </Button>
                        </div>
                    </div>
                )}

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{error}</div>
                        <Button variant="ghost" size="sm" onClick={fetchSummaries}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">Retry</Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="space-y-2">
                        {[...Array(4)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
                                <Skeleton className="w-10 h-10 rounded-full" />
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-3 w-28" />
                                </div>
                                <Skeleton className="h-5 w-20 rounded-full" />
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && selectedTermId && summaries.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <Award size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">No report cards yet</h3>
                        <p className="text-sm text-gray-500 max-w-xs mx-auto">
                            Select a class and run Step 1 → Step 2 above to generate report cards.
                        </p>
                    </div>
                )}

                {/* ── Prompt ── */}
                {!loading && !selectedTermId && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <Award size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">Select a term</h3>
                        <p className="text-sm text-gray-500 max-w-xs mx-auto">
                            Choose a session and term above to view and manage report cards.
                        </p>
                    </div>
                )}

                {/* ── Summaries list ── */}
                {!loading && !error && summaries.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50">
                            <p className="text-sm font-semibold text-gray-900">
                                Report cards · {total} total
                            </p>
                            <div className="flex items-center gap-2 text-xs text-gray-500">
                                <span className="flex items-center gap-1">
                                    <CheckCircle2 size={11} className="text-green-500" />
                                    {publishedCount} published
                                </span>
                            </div>
                        </div>
                        <div className="divide-y divide-gray-100">
                            {summaries.map((summary) => {
                                const statusCfg = STATUS_CONFIG[(summary as any).status ?? 'DRAFT']
                                return (
                                    <div key={summary.id}
                                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors group">
                                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-xs font-semibold text-blue-700 flex-shrink-0">
                                            {summary.student?.user?.firstName?.[0]}
                                            {summary.student?.user?.lastName?.[0]}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-gray-900 truncate">
                                                {summary.student?.user
                                                    ? `${summary.student.user.firstName} ${summary.student.user.lastName}`
                                                    : summary.studentId}
                                            </p>
                                            <div className="flex items-center gap-3 text-xs text-gray-500 mt-0.5">
                                                <span>Avg: <strong className="text-gray-900">{summary.average?.toFixed(1)}%</strong></span>
                                                {summary.positionInClass && (
                                                    <span>Position: <strong className="text-gray-900">#{summary.positionInClass}</strong></span>
                                                )}
                                                <span>{summary.totalSubjects} subject{summary.totalSubjects !== 1 ? 's' : ''}</span>
                                            </div>
                                        </div>
                                        <Badge variant="outline" className={`text-xs flex-shrink-0 ${statusCfg.class}`}>
                                            {statusCfg.label}
                                        </Badge>
                                        <Link
                                            href={`${base}/results/${summary.studentId}/term/${selectedTermId}`}
                                            className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                                        >
                                            <Eye size={13} />
                                            View
                                            <ArrowRight size={11} />
                                        </Link>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* ── Confirm publish dialog ── */}
            <Dialog open={confirmPublishOpen} onOpenChange={setConfirmPublishOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Publish report cards</DialogTitle>
                        <DialogDescription>
                            Students will immediately be able to view and download their results.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-blue-50 border border-blue-100 rounded-lg p-4">
                            <Send size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-blue-800">
                                You are about to publish{' '}
                                <strong>{summaries.filter((s) => (s as any).status !== 'PUBLISHED').length}</strong>{' '}
                                report card{summaries.filter((s) => (s as any).status !== 'PUBLISHED').length !== 1 ? 's' : ''}.
                                This will notify students and cannot be easily undone.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setConfirmPublishOpen(false)} disabled={publishing}>
                            Cancel
                        </Button>
                        <Button onClick={handlePublish} disabled={publishing}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
                            {publishing && <RefreshCw size={14} className="animate-spin" />}
                            Publish now
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
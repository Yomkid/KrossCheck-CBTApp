'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    StudentEnrollment,
    AcademicSession,
    AcademicClass,
} from '@/lib/services/academic-records.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogDescription,
} from '@/components/ui/dialog'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import {
    Plus,
    Search,
    ChevronRight,
    RefreshCw,
    AlertCircle,
    X,
    CheckSquare,
    ArrowRight,
    Users,
    GraduationCap,
    RotateCcw,
} from 'lucide-react'

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG: Record<string, { label: string; class: string }> = {
    ACTIVE: { label: 'Active', class: 'text-green-700 bg-green-50 border-green-200' },
    PROMOTED: { label: 'Promoted', class: 'text-blue-700 bg-blue-50 border-blue-200' },
    REPEATED: { label: 'Repeated', class: 'text-amber-700 bg-amber-50 border-amber-200' },
    GRADUATED: { label: 'Graduated', class: 'text-purple-700 bg-purple-50 border-purple-200' },
    TRANSFERRED: { label: 'Transferred', class: 'text-gray-600 bg-gray-50 border-gray-200' },
    WITHDRAWN: { label: 'Withdrawn', class: 'text-red-700 bg-red-50 border-red-200' },
}

export default function EnrollmentsPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    // ─── State ───────────────────────────────────────────────────────────────────
    const [enrollments, setEnrollments] = useState<StudentEnrollment[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [filterSessionId, setFilterSessionId] = useState('')
    const [filterClassId, setFilterClassId] = useState('')
    const [filterStatus, setFilterStatus] = useState('')
    const [page, setPage] = useState(1)
    const pageSize = 20

    // Reference data
    const [sessions, setSessions] = useState<AcademicSession[]>([])
    const [classes, setClasses] = useState<AcademicClass[]>([])
    const [terms, setTerms] = useState<{ id: string; name: string }[]>([])

    // Dialogs
    const [enrollOpen, setEnrollOpen] = useState(false)
    const [bulkEnrollOpen, setBulkEnrollOpen] = useState(false)
    const [promoteOpen, setPromoteOpen] = useState(false)
    const [promoteClassOpen, setPromoteClassOpen] = useState(false)
    const [submitting, setSubmitting] = useState(false)

    // Enroll form
    const [enrollForm, setEnrollForm] = useState({
        studentId: '',
        classId: '',
        sessionId: '',
        termId: '',
        note: '',
    })

    // Bulk enroll form
    const [bulkForm, setBulkForm] = useState({
        studentIds: '',
        classId: '',
        sessionId: '',
        termId: '',
    })

    // Promote class form
    const [promoteClassForm, setPromoteClassForm] = useState({
        fromClassId: '',
        sessionId: '',
        toSessionId: '',
        note: '',
    })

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

    // Load terms when session selected in enroll form
    useEffect(() => {
        if (!orgId || !enrollForm.sessionId) { setTerms([]); return }
        academicRecordsService.terms
            .list(orgId, enrollForm.sessionId, { take: 10 })
            .then((d) => setTerms(d.items))
            .catch(() => { })
    }, [orgId, enrollForm.sessionId])

    // ─── Fetch enrollments ────────────────────────────────────────────────────────
    const fetchEnrollments = useCallback(async () => {
        if (!orgId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.enrollments.list(orgId, {
                sessionId: filterSessionId || undefined,
                classId: filterClassId || undefined,
                status: filterStatus || undefined,
                skip: (page - 1) * pageSize,
                take: pageSize,
            })
            setEnrollments(data.items)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load enrollments')
        } finally {
            setLoading(false)
        }
    }, [orgId, filterSessionId, filterClassId, filterStatus, page])

    useEffect(() => { fetchEnrollments() }, [fetchEnrollments])
    useEffect(() => { setPage(1) }, [filterSessionId, filterClassId, filterStatus, search])

    // ─── Enroll single ────────────────────────────────────────────────────────────
    const handleEnroll = async () => {
        if (!orgId || !enrollForm.studentId || !enrollForm.classId || !enrollForm.sessionId) {
            toast({ title: 'Student, class and session are required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.enrollments.create(orgId, {
                studentId: enrollForm.studentId.trim(),
                classId: enrollForm.classId,
                sessionId: enrollForm.sessionId,
                termId: enrollForm.termId || undefined,
                note: enrollForm.note || undefined,
            })
            toast({ title: 'Student enrolled successfully' })
            setEnrollOpen(false)
            setEnrollForm({ studentId: '', classId: '', sessionId: '', termId: '', note: '' })
            fetchEnrollments()
        } catch (err: any) {
            toast({
                title: 'Enrollment failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Bulk enroll ──────────────────────────────────────────────────────────────
    const handleBulkEnroll = async () => {
        if (!orgId || !bulkForm.studentIds.trim() || !bulkForm.classId || !bulkForm.sessionId) {
            toast({ title: 'Student IDs, class and session are required', variant: 'destructive' })
            return
        }
        const studentIds = bulkForm.studentIds
            .split(/[\n,]/)
            .map((s) => s.trim())
            .filter(Boolean)

        setSubmitting(true)
        try {
            const result = await academicRecordsService.enrollments.bulkEnroll(orgId, {
                studentIds,
                classId: bulkForm.classId,
                sessionId: bulkForm.sessionId,
                termId: bulkForm.termId || undefined,
            })
            toast({
                title: `${result.enrolled} student${result.enrolled !== 1 ? 's' : ''} enrolled`,
                description: result.errors.length > 0
                    ? `${result.errors.length} failed or already enrolled.`
                    : undefined,
            })
            setBulkEnrollOpen(false)
            setBulkForm({ studentIds: '', classId: '', sessionId: '', termId: '' })
            fetchEnrollments()
        } catch (err: any) {
            toast({
                title: 'Bulk enrollment failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Promote entire class ─────────────────────────────────────────────────────
    const handlePromoteClass = async () => {
        if (!orgId || !promoteClassForm.fromClassId || !promoteClassForm.sessionId || !promoteClassForm.toSessionId) {
            toast({ title: 'Class and sessions are required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            const result = await academicRecordsService.enrollments.promoteClass(orgId, {
                fromClassId: promoteClassForm.fromClassId,
                sessionId: promoteClassForm.sessionId,
                toSessionId: promoteClassForm.toSessionId,
                note: promoteClassForm.note || undefined,
            })
            toast({
                title: `${result.promoted} student${result.promoted !== 1 ? 's' : ''} promoted`,
                description: result.errors.length > 0
                    ? `${result.errors.length} could not be promoted.`
                    : undefined,
            })
            setPromoteClassOpen(false)
            setPromoteClassForm({ fromClassId: '', sessionId: '', toSessionId: '', note: '' })
            fetchEnrollments()
        } catch (err: any) {
            toast({
                title: 'Promotion failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700 transition-colors">
                                Academic Records
                            </Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Enrollments</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Enrollments</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Enroll students into classes and manage promotions
                        </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                        <Button
                            variant="outline"
                            onClick={() => setPromoteClassOpen(true)}
                            className="gap-2 text-sm"
                        >
                            <GraduationCap size={15} />
                            Promote class
                        </Button>
                        <Button
                            variant="outline"
                            onClick={() => setBulkEnrollOpen(true)}
                            className="gap-2 text-sm"
                        >
                            <Users size={15} />
                            Bulk enroll
                        </Button>
                        <Button
                            onClick={() => setEnrollOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            <Plus size={16} />
                            Enroll student
                        </Button>
                    </div>
                </div>
            </div>

            <div className="px-6 py-6 max-w-6xl mx-auto space-y-5">

                {/* ── Filters ── */}
                <div className="flex items-center gap-3 flex-wrap">
                    <Select value={filterSessionId} onValueChange={setFilterSessionId}>
                        <SelectTrigger className="w-40 bg-white">
                            <SelectValue placeholder="All sessions" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">All sessions</SelectItem>
                            {sessions.map((s) => (
                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={filterClassId} onValueChange={setFilterClassId}>
                        <SelectTrigger className="w-40 bg-white">
                            <SelectValue placeholder="All classes" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">All classes</SelectItem>
                            {classes.map((c) => (
                                <SelectItem key={c.id} value={c.id}>
                                    {c.name}{c.section ? ` (${c.section})` : ''}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-36 bg-white">
                            <SelectValue placeholder="All status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">All status</SelectItem>
                            {Object.entries(STATUS_CONFIG).map(([k, v]) => (
                                <SelectItem key={k} value={k}>{v.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    {!loading && (
                        <span className="text-sm text-gray-500 ml-auto">
                            {total} enrollment{total !== 1 ? 's' : ''}
                        </span>
                    )}
                    <Button variant="ghost" size="icon" onClick={fetchEnrollments}
                        className="text-gray-400 hover:text-gray-600">
                        <RefreshCw size={15} />
                    </Button>
                </div>

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{error}</div>
                        <Button variant="ghost" size="sm" onClick={fetchEnrollments}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">Retry</Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="space-y-2">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
                                <Skeleton className="w-10 h-10 rounded-full" />
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-3 w-56" />
                                </div>
                                <Skeleton className="h-5 w-20 rounded-full" />
                                <Skeleton className="h-5 w-16 rounded-full" />
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && enrollments.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <CheckSquare size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            No enrollments found
                        </h3>
                        <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
                            Enroll students into classes to track their academic journey.
                        </p>
                        <Button
                            onClick={() => setEnrollOpen(true)}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            <Plus size={15} />
                            Enroll first student
                        </Button>
                    </div>
                )}

                {/* ── Enrollment list ── */}
                {!loading && !error && enrollments.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <div className="divide-y divide-gray-100">
                            {enrollments.map((enrollment) => {
                                const statusCfg = STATUS_CONFIG[enrollment.status] ?? STATUS_CONFIG.ACTIVE
                                return (
                                    <div key={enrollment.id}
                                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors">
                                        <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-blue-700">
                                            {enrollment.student?.user?.firstName?.[0]}
                                            {enrollment.student?.user?.lastName?.[0]}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <p className="text-sm font-semibold text-gray-900 truncate">
                                                {enrollment.student?.user
                                                    ? `${enrollment.student.user.firstName} ${enrollment.student.user.lastName}`
                                                    : enrollment.studentId}
                                            </p>
                                            <div className="flex items-center gap-2 text-xs text-gray-500 mt-0.5">
                                                {enrollment.class && (
                                                    <span>{enrollment.class.name}</span>
                                                )}
                                                {enrollment.session && (
                                                    <span>· {enrollment.session.name}</span>
                                                )}
                                                {enrollment.term && (
                                                    <span>· {enrollment.term.name}</span>
                                                )}
                                            </div>
                                        </div>
                                        <Badge variant="outline" className={`text-xs flex-shrink-0 ${statusCfg.class}`}>
                                            {statusCfg.label}
                                        </Badge>
                                        <Link href={`${base}/students/${enrollment.studentId}`}
                                            className="text-blue-600 flex-shrink-0">
                                            <ArrowRight size={14} />
                                        </Link>
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                )}

                {/* ── Pagination ── */}
                {!loading && totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2">
                        <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                                Previous
                            </Button>
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Enroll Dialog ── */}
            <Dialog open={enrollOpen} onOpenChange={setEnrollOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Enroll student</DialogTitle>
                        <DialogDescription>Enroll a student into a class for a session.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Student ID <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="Paste student profile ID"
                                value={enrollForm.studentId}
                                onChange={(e) => setEnrollForm((f) => ({ ...f, studentId: e.target.value }))}
                                className="font-mono text-sm"
                                autoFocus
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Session <span className="text-red-500">*</span>
                            </label>
                            <Select value={enrollForm.sessionId}
                                onValueChange={(v) => setEnrollForm((f) => ({ ...f, sessionId: v, termId: '' }))}>
                                <SelectTrigger><SelectValue placeholder="Select session" /></SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Class <span className="text-red-500">*</span>
                            </label>
                            <Select value={enrollForm.classId}
                                onValueChange={(v) => setEnrollForm((f) => ({ ...f, classId: v }))}>
                                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                                <SelectContent>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}{c.section ? ` (${c.section})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        {terms.length > 0 && (
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">
                                    Term <span className="text-gray-400 font-normal text-xs">(optional)</span>
                                </label>
                                <Select value={enrollForm.termId}
                                    onValueChange={(v) => setEnrollForm((f) => ({ ...f, termId: v }))}>
                                    <SelectTrigger><SelectValue placeholder="Select term" /></SelectTrigger>
                                    <SelectContent>
                                        {terms.map((t) => (
                                            <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Note <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                placeholder="e.g. Transfer student"
                                value={enrollForm.note}
                                onChange={(e) => setEnrollForm((f) => ({ ...f, note: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEnrollOpen(false)} disabled={submitting}>Cancel</Button>
                        <Button onClick={handleEnroll}
                            disabled={submitting || !enrollForm.studentId || !enrollForm.classId || !enrollForm.sessionId}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Enroll student
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Bulk Enroll Dialog ── */}
            <Dialog open={bulkEnrollOpen} onOpenChange={setBulkEnrollOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Bulk enroll students</DialogTitle>
                        <DialogDescription>
                            Paste student IDs — one per line or comma-separated.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <textarea
                            value={bulkForm.studentIds}
                            onChange={(e) => setBulkForm((f) => ({ ...f, studentIds: e.target.value }))}
                            placeholder="uuid-1&#10;uuid-2&#10;uuid-3"
                            rows={5}
                            autoFocus
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Session <span className="text-red-500">*</span>
                            </label>
                            <Select value={bulkForm.sessionId}
                                onValueChange={(v) => setBulkForm((f) => ({ ...f, sessionId: v }))}>
                                <SelectTrigger><SelectValue placeholder="Select session" /></SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Class <span className="text-red-500">*</span>
                            </label>
                            <Select value={bulkForm.classId}
                                onValueChange={(v) => setBulkForm((f) => ({ ...f, classId: v }))}>
                                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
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
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setBulkEnrollOpen(false)} disabled={submitting}>Cancel</Button>
                        <Button onClick={handleBulkEnroll}
                            disabled={submitting || !bulkForm.studentIds.trim() || !bulkForm.classId || !bulkForm.sessionId}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Enroll students
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Promote Class Dialog ── */}
            <Dialog open={promoteClassOpen} onOpenChange={setPromoteClassOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Promote entire class</DialogTitle>
                        <DialogDescription>
                            Move all active students in a class to the next session. The
                            next class is determined by your progression map.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Class to promote <span className="text-red-500">*</span>
                            </label>
                            <Select value={promoteClassForm.fromClassId}
                                onValueChange={(v) => setPromoteClassForm((f) => ({ ...f, fromClassId: v }))}>
                                <SelectTrigger><SelectValue placeholder="Select class" /></SelectTrigger>
                                <SelectContent>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}{c.section ? ` (${c.section})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                From session <span className="text-red-500">*</span>
                            </label>
                            <Select value={promoteClassForm.sessionId}
                                onValueChange={(v) => setPromoteClassForm((f) => ({ ...f, sessionId: v }))}>
                                <SelectTrigger><SelectValue placeholder="Current session" /></SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex items-center justify-center py-1">
                            <div className="flex items-center gap-2 text-sm text-gray-500">
                                <RotateCcw size={14} />
                                promoted to next class in
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                To session <span className="text-red-500">*</span>
                            </label>
                            <Select value={promoteClassForm.toSessionId}
                                onValueChange={(v) => setPromoteClassForm((f) => ({ ...f, toSessionId: v }))}>
                                <SelectTrigger><SelectValue placeholder="New session" /></SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Note <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                placeholder="e.g. End of 2024/2025 session"
                                value={promoteClassForm.note}
                                onChange={(e) => setPromoteClassForm((f) => ({ ...f, note: e.target.value }))}
                            />
                        </div>
                        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                            Students without a progression rule will be flagged as errors and not promoted.
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPromoteClassOpen(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button onClick={handlePromoteClass}
                            disabled={submitting || !promoteClassForm.fromClassId || !promoteClassForm.sessionId || !promoteClassForm.toSessionId}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Promote class
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    AcademicSession,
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
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useToast } from '@/components/ui/use-toast'
import {
    Plus,
    Search,
    MoreVertical,
    ChevronRight,
    Calendar,
    CheckCircle2,
    Clock,
    Trash2,
    Pencil,
    Zap,
    BookOpen,
    AlertCircle,
    RefreshCw,
    X,
    ArrowRight,
} from 'lucide-react'

// ─── Form state ───────────────────────────────────────────────────────────────
interface SessionForm {
    name: string
    startDate: string
    endDate: string
    isActive: boolean
}

const EMPTY_FORM: SessionForm = {
    name: '',
    startDate: '',
    endDate: '',
    isActive: false,
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SessionsPage() {
    const { org: activeOrg } = useAuth() // ✅ Get org from auth context
    
    const orgId = activeOrg?.id // ✅ Extract orgId from activeOrg
    
    const { toast } = useToast()
    // ─── State ───────────────────────────────────────────────────────────────────
    const [sessions, setSessions] = useState<AcademicSession[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [page, setPage] = useState(1)
    const pageSize = 20

    // Dialog state
    const [createOpen, setCreateOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [selectedSession, setSelectedSession] = useState<AcademicSession | null>(null)
    const [form, setForm] = useState<SessionForm>(EMPTY_FORM)
    const [submitting, setSubmitting] = useState(false)
    const [activating, setActivating] = useState<string | null>(null)
    const [deleting, setDeleting] = useState(false)

    const base = `/dashboard/academic-records`

    // ─── Fetch ───────────────────────────────────────────────────────────────────
    const fetchSessions = useCallback(async () => {
        if (!orgId) {
            console.log('No orgId available')
            return
        }
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.sessions.list(orgId, {
                search: search || undefined,
                skip: (page - 1) * pageSize,
                take: pageSize,
            })
            setSessions(data.items)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load sessions')
        } finally {
            setLoading(false)
        }
    }, [orgId, search, page])

    useEffect(() => {
        fetchSessions()
    }, [fetchSessions])

    // Reset page on search
    useEffect(() => {
        setPage(1)
    }, [search])

    // ─── Create ───────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        if (!orgId) return
        if (!form.name.trim()) {
            toast({ title: 'Session name is required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.sessions.create(orgId, {
                name: form.name.trim(),
                startDate: form.startDate || undefined,
                endDate: form.endDate || undefined,
                isActive: form.isActive,
            })
            toast({ title: 'Session created', description: `"${form.name}" has been created.` })
            setCreateOpen(false)
            setForm(EMPTY_FORM)
            fetchSessions()
        } catch (err: any) {
            toast({
                title: 'Failed to create session',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Edit ─────────────────────────────────────────────────────────────────────
    const openEdit = (session: AcademicSession) => {
        setSelectedSession(session)
        setForm({
            name: session.name,
            startDate: session.startDate?.slice(0, 10) ?? '',
            endDate: session.endDate?.slice(0, 10) ?? '',
            isActive: session.isActive,
        })
        setEditOpen(true)
    }

    const handleEdit = async () => {
        if (!orgId || !selectedSession || !form.name.trim()) return
        setSubmitting(true)
        try {
            await academicRecordsService.sessions.update(orgId, selectedSession.id, {
                name: form.name.trim(),
                startDate: form.startDate || undefined,
                endDate: form.endDate || undefined,
            })
            toast({ title: 'Session updated' })
            setEditOpen(false)
            fetchSessions()
        } catch (err: any) {
            toast({
                title: 'Failed to update session',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Activate ─────────────────────────────────────────────────────────────────
    const handleActivate = async (session: AcademicSession) => {
        if (!orgId || session.isActive) return
        setActivating(session.id)
        try {
            await academicRecordsService.sessions.activate(orgId, session.id)
            toast({
                title: 'Session activated',
                description: `"${session.name}" is now the active session.`,
            })
            fetchSessions()
        } catch (err: any) {
            toast({
                title: 'Failed to activate session',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setActivating(null)
        }
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    const openDelete = (session: AcademicSession) => {
        setSelectedSession(session)
        setDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (!orgId || !selectedSession) return
        setDeleting(true)
        try {
            await academicRecordsService.sessions.remove(orgId, selectedSession.id)
            toast({ title: 'Session deleted' })
            setDeleteOpen(false)
            fetchSessions()
        } catch (err: any) {
            toast({
                title: 'Failed to delete session',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
        }
    }

    // ─── Helpers ──────────────────────────────────────────────────────────────────
    const formatDate = (d: string | null) => {
        if (!d) return '—'
        return new Date(d).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'short',
            year: 'numeric',
        })
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    // ✅ Show loading or error state if no org
    if (!activeOrg) {
        return (
            <div className="min-h-screen bg-[#fafaf9] flex items-center justify-center">
                <div className="text-center">
                    <h2 className="text-xl font-semibold text-gray-900">No Organization Selected</h2>
                    <p className="text-gray-600 mt-2">Please select an organization to continue.</p>
                </div>
            </div>
        )
    }



    // ─── Render ───────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700 transition-colors">
                                Academic Records
                            </Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Sessions</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Academic Sessions</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Define academic years for {activeOrg.name}
                        </p>
                    </div>
                    <Button
                        onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                        className="bg-blue-600 hover:bg-blue-700 gap-2"
                    >
                        <Plus size={16} />
                        New Session
                    </Button>
                </div>
            </div>

            <div className="px-6 py-6 max-w-5xl mx-auto space-y-6">

                {/* ── Search + count ── */}
                <div className="flex items-center gap-3">
                    <div className="relative flex-1 max-w-sm">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <Input
                            placeholder="Search sessions..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 bg-white"
                        />
                        {search && (
                            <button
                                onClick={() => setSearch('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>
                    {!loading && (
                        <span className="text-sm text-gray-500">
                            {total} session{total !== 1 ? 's' : ''}
                        </span>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={fetchSessions}
                        className="text-gray-400 hover:text-gray-600"
                    >
                        <RefreshCw size={15} />
                    </Button>
                </div>

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{error}</div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={fetchSessions}
                            className="text-red-600 hover:text-red-700 hover:bg-red-100 h-auto py-0"
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="space-y-3">
                        {[...Array(3)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-5">
                                <div className="flex items-start justify-between">
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-48" />
                                        <Skeleton className="h-4 w-32" />
                                    </div>
                                    <Skeleton className="h-6 w-20 rounded-full" />
                                </div>
                                <div className="flex gap-6 mt-4">
                                    <Skeleton className="h-4 w-28" />
                                    <Skeleton className="h-4 w-28" />
                                    <Skeleton className="h-4 w-20" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && sessions.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <Calendar size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            {search ? 'No sessions found' : 'No sessions yet'}
                        </h3>
                        <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
                            {search
                                ? `No sessions match "${search}". Try a different search.`
                                : 'Create your first academic session to get started.'}
                        </p>
                        {!search && (
                            <Button
                                onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                                className="bg-blue-600 hover:bg-blue-700 gap-2"
                            >
                                <Plus size={15} />
                                Create first session
                            </Button>
                        )}
                    </div>
                )}

                {/* ── Sessions list ── */}
                {!loading && !error && sessions.length > 0 && (
                    <div className="space-y-3">
                        {sessions.map((session) => (
                            <div
                                key={session.id}
                                className={`bg-white border rounded-xl p-5 transition-all ${session.isActive
                                    ? 'border-blue-200 ring-1 ring-blue-100'
                                    : 'border-gray-200 hover:border-gray-300'
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-4">
                                    {/* Left */}
                                    <div className="flex items-start gap-3 min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${session.isActive
                                                ? 'bg-blue-50 border border-blue-100'
                                                : 'bg-gray-50 border border-gray-200'
                                                }`}
                                        >
                                            <Calendar
                                                size={18}
                                                className={session.isActive ? 'text-blue-600' : 'text-gray-400'}
                                            />
                                        </div>
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <h3 className="font-semibold text-gray-900">{session.name}</h3>
                                                {session.isActive && (
                                                    <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-medium">
                                                        Active
                                                    </Badge>
                                                )}
                                            </div>
                                            {/* Dates */}
                                            <div className="flex items-center gap-4 mt-1.5 text-sm text-gray-500 flex-wrap">
                                                <span className="flex items-center gap-1.5">
                                                    <Clock size={12} />
                                                    {formatDate(session.startDate)} — {formatDate(session.endDate)}
                                                </span>
                                                {session.termCount !== undefined && (
                                                    <span className="flex items-center gap-1.5">
                                                        <BookOpen size={12} />
                                                        {session.termCount} term{session.termCount !== 1 ? 's' : ''}
                                                    </span>
                                                )}
                                                {session.enrollmentCount !== undefined && (
                                                    <span className="flex items-center gap-1.5">
                                                        <CheckCircle2 size={12} />
                                                        {session.enrollmentCount} enrollment{session.enrollmentCount !== 1 ? 's' : ''}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right — actions */}
                                    <div className="flex items-center gap-2 flex-shrink-0">
                                        {/* Activate button — only shown when not active */}
                                        {!session.isActive && (
                                            <Button
                                                variant="outline"
                                                size="sm"
                                                onClick={() => handleActivate(session)}
                                                disabled={activating === session.id}
                                                className="text-xs gap-1.5 border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-600 hover:bg-blue-50"
                                            >
                                                {activating === session.id ? (
                                                    <RefreshCw size={12} className="animate-spin" />
                                                ) : (
                                                    <Zap size={12} />
                                                )}
                                                Set active
                                            </Button>
                                        )}

                                        {/* View terms */}
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            asChild
                                            className="text-xs gap-1.5 border-gray-200"
                                        >
                                            <Link href={`${base}/sessions/${session.id}/terms`}>
                                                <BookOpen size={12} />
                                                Terms
                                                <ArrowRight size={11} />
                                            </Link>
                                        </Button>

                                        {/* More */}
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-gray-400 hover:text-gray-600"
                                                >
                                                    <MoreVertical size={15} />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-44">
                                                <DropdownMenuItem onClick={() => openEdit(session)}>
                                                    <Pencil size={14} className="mr-2" />
                                                    Edit session
                                                </DropdownMenuItem>
                                                {!session.isActive && (
                                                    <DropdownMenuItem
                                                        onClick={() => handleActivate(session)}
                                                        disabled={activating === session.id}
                                                    >
                                                        <Zap size={14} className="mr-2" />
                                                        Set as active
                                                    </DropdownMenuItem>
                                                )}
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    onClick={() => openDelete(session)}
                                                    className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                                    disabled={session.isActive}
                                                >
                                                    <Trash2 size={14} className="mr-2" />
                                                    {session.isActive ? 'Cannot delete active' : 'Delete session'}
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Pagination ── */}
                {!loading && totalPages > 1 && (
                    <div className="flex items-center justify-between pt-2">
                        <span className="text-sm text-gray-500">
                            Page {page} of {totalPages}
                        </span>
                        <div className="flex gap-2">
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}
                            >
                                Previous
                            </Button>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}
                            >
                                Next
                            </Button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Create Dialog ── */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Create academic session</DialogTitle>
                        <DialogDescription>
                            A session represents an academic year, e.g. 2025/2026.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Session name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="e.g. 2025/2026"
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Start date</label>
                                <Input
                                    type="date"
                                    value={form.startDate}
                                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">End date</label>
                                <Input
                                    type="date"
                                    value={form.endDate}
                                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                                />
                            </div>
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 text-blue-600 accent-blue-600"
                            />
                            <span className="text-sm text-gray-700">Set as active session immediately</span>
                        </label>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setCreateOpen(false)}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={submitting || !form.name.trim()}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Create session
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Edit Dialog ── */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit session</DialogTitle>
                        <DialogDescription>
                            Update the name or date range for this session.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Session name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Start date</label>
                                <Input
                                    type="date"
                                    value={form.startDate}
                                    onChange={(e) => setForm((f) => ({ ...f, startDate: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">End date</label>
                                <Input
                                    type="date"
                                    value={form.endDate}
                                    onChange={(e) => setForm((f) => ({ ...f, endDate: e.target.value }))}
                                />
                            </div>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setEditOpen(false)}
                            disabled={submitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleEdit}
                            disabled={submitting || !form.name.trim()}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Save changes
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Delete Dialog ── */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete session</DialogTitle>
                        <DialogDescription>
                            This action cannot be undone.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
                            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-700">
                                Are you sure you want to delete{' '}
                                <strong>"{selectedSession?.name}"</strong>? This will also
                                delete all terms inside it. Sessions with enrollments cannot
                                be deleted.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => setDeleteOpen(false)}
                            disabled={deleting}
                        >
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="gap-2"
                        >
                            {deleting && <RefreshCw size={14} className="animate-spin" />}
                            Delete session
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
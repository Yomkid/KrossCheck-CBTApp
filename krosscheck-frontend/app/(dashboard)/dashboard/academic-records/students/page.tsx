'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    StudentProfile,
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
    MoreVertical,
    Pencil,
    Trash2,
    RefreshCw,
    AlertCircle,
    X,
    Users,
    Eye,
    UserCheck,
    UserX,
    GraduationCap,
    ArrowRight,
} from 'lucide-react'

// ─── Status config ────────────────────────────────────────────────────────────
const STATUS_CONFIG = {
    ACTIVE: { label: 'Active', class: 'text-green-700 bg-green-50 border-green-200' },
    GRADUATED: { label: 'Graduated', class: 'text-blue-700 bg-blue-50 border-blue-200' },
    WITHDRAWN: { label: 'Withdrawn', class: 'text-gray-600 bg-gray-50 border-gray-200' },
    SUSPENDED: { label: 'Suspended', class: 'text-red-700 bg-red-50 border-red-200' },
}

// ─── Form ─────────────────────────────────────────────────────────────────────
interface StudentForm {
    userId: string
    studentCode: string
    currentClassId: string
    admittedAt: string
}

const EMPTY_FORM: StudentForm = {
    userId: '',
    studentCode: '',
    currentClassId: '',
    admittedAt: '',
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function StudentsPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    // ─── State ───────────────────────────────────────────────────────────────────
    const [students, setStudents] = useState<StudentProfile[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [filterStatus, setFilterStatus] = useState<string>('')
    const [filterClassId, setFilterClassId] = useState<string>('')
    const [page, setPage] = useState(1)
    const pageSize = 20

    // Classes for filter dropdown
    const [classes, setClasses] = useState<{ id: string; name: string; section: string | null }[]>([])

    // Dialog state
    const [createOpen, setCreateOpen] = useState(false)
    const [statusOpen, setStatusOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [selected, setSelected] = useState<StudentProfile | null>(null)
    const [form, setForm] = useState<StudentForm>(EMPTY_FORM)
    const [newStatus, setNewStatus] = useState<string>('')
    const [statusNote, setStatusNote] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [deleting, setDeleting] = useState(false)

    const base = '/dashboard/academic-records'

    // ─── Fetch classes for filter ─────────────────────────────────────────────────
    useEffect(() => {
        if (!orgId) return
        academicRecordsService.classes
            .list(orgId, { isActive: true, take: 100 })
            .then((d) => setClasses(d.items.map((c) => ({ id: c.id, name: c.name, section: c.section }))))
            .catch(() => { })
    }, [orgId])

    // ─── Fetch students ───────────────────────────────────────────────────────────
    const fetchStudents = useCallback(async () => {
        if (!orgId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.students.list(orgId, {
                search: search || undefined,
                status: filterStatus || undefined,
                classId: filterClassId || undefined,
                skip: (page - 1) * pageSize,
                take: pageSize,
            })
            setStudents(data.items)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load students')
        } finally {
            setLoading(false)
        }
    }, [orgId, search, filterStatus, filterClassId, page])

    useEffect(() => { fetchStudents() }, [fetchStudents])
    useEffect(() => { setPage(1) }, [search, filterStatus, filterClassId])

    // ─── Create ───────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        if (!orgId || !form.userId.trim()) {
            toast({ title: 'User ID is required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.students.create(orgId, {
                userId: form.userId.trim(),
                studentCode: form.studentCode.trim() || undefined,
                currentClassId: form.currentClassId || undefined,
                admittedAt: form.admittedAt || undefined,
            })
            toast({ title: 'Student profile created' })
            setCreateOpen(false)
            setForm(EMPTY_FORM)
            fetchStudents()
        } catch (err: any) {
            toast({
                title: 'Failed to create student',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Update status ────────────────────────────────────────────────────────────
    const openStatusDialog = (student: StudentProfile, status: string) => {
        setSelected(student)
        setNewStatus(status)
        setStatusNote('')
        setStatusOpen(true)
    }

    const handleStatusUpdate = async () => {
        if (!orgId || !selected) return
        setSubmitting(true)
        try {
            await academicRecordsService.students.updateStatus(orgId, selected.id, {
                status: newStatus as any,
                note: statusNote || undefined,
            })
            toast({ title: `Student marked as ${newStatus.toLowerCase()}` })
            setStatusOpen(false)
            fetchStudents()
        } catch (err: any) {
            toast({
                title: 'Failed to update status',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    const handleDelete = async () => {
        if (!orgId || !selected) return
        setDeleting(true)
        try {
            await academicRecordsService.students.remove(orgId, selected.id)
            toast({ title: 'Student profile deleted' })
            setDeleteOpen(false)
            fetchStudents()
        } catch (err: any) {
            toast({
                title: 'Failed to delete student',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

    const getInitials = (s: StudentProfile) => {
        const first = s.user?.firstName?.[0] ?? ''
        const last = s.user?.lastName?.[0] ?? ''
        return (first + last).toUpperCase() || s.studentCode.slice(0, 2).toUpperCase()
    }

    // ─── Render ───────────────────────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700 transition-colors">
                                Academic Records
                            </Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Students</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Students</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage student profiles, status and academic history
                        </p>
                    </div>
                    <Button
                        onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                        className="bg-blue-600 hover:bg-blue-700 gap-2"
                    >
                        <Plus size={16} />
                        Add Student
                    </Button>
                </div>
            </div>

            <div className="px-6 py-6 max-w-6xl mx-auto space-y-5">

                {/* ── Filters ── */}
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative flex-1 max-w-sm">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <Input
                            placeholder="Search by name or student code..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            className="pl-9 bg-white"
                        />
                        {search && (
                            <button onClick={() => setSearch('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <Select value={filterStatus} onValueChange={setFilterStatus}>
                        <SelectTrigger className="w-36 bg-white">
                            <SelectValue placeholder="All status" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="">All status</SelectItem>
                            <SelectItem value="ACTIVE">Active</SelectItem>
                            <SelectItem value="GRADUATED">Graduated</SelectItem>
                            <SelectItem value="WITHDRAWN">Withdrawn</SelectItem>
                            <SelectItem value="SUSPENDED">Suspended</SelectItem>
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

                    {!loading && (
                        <span className="text-sm text-gray-500 ml-auto">
                            {total} student{total !== 1 ? 's' : ''}
                        </span>
                    )}
                    <Button variant="ghost" size="icon" onClick={fetchStudents}
                        className="text-gray-400 hover:text-gray-600">
                        <RefreshCw size={15} />
                    </Button>
                </div>

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{error}</div>
                        <Button variant="ghost" size="sm" onClick={fetchStudents}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">Retry</Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="space-y-2">
                        {[...Array(5)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-4">
                                <Skeleton className="w-10 h-10 rounded-full flex-shrink-0" />
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-40" />
                                    <Skeleton className="h-3 w-24" />
                                </div>
                                <Skeleton className="h-5 w-16 rounded-full" />
                                <Skeleton className="h-5 w-20 rounded-full" />
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && students.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <Users size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            {search || filterStatus || filterClassId ? 'No students found' : 'No students yet'}
                        </h3>
                        <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
                            {search || filterStatus || filterClassId
                                ? 'Try adjusting your filters.'
                                : 'Add your first student to get started.'}
                        </p>
                        {!search && !filterStatus && !filterClassId && (
                            <Button
                                onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                                className="bg-blue-600 hover:bg-blue-700 gap-2"
                            >
                                <Plus size={15} />
                                Add student
                            </Button>
                        )}
                    </div>
                )}

                {/* ── Students list ── */}
                {!loading && !error && students.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <div className="divide-y divide-gray-100">
                            {students.map((student) => {
                                const statusCfg = STATUS_CONFIG[student.status] ?? STATUS_CONFIG.ACTIVE
                                return (
                                    <div
                                        key={student.id}
                                        className="flex items-center gap-4 px-5 py-3.5 hover:bg-gray-50 transition-colors group"
                                    >
                                        {/* Avatar */}
                                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0 text-sm font-semibold text-blue-700 overflow-hidden">
                                            {student.passportUrl ? (
                                                <img
                                                    src={student.passportUrl}
                                                    alt={student.studentCode}
                                                    className="w-full h-full object-cover"
                                                />
                                            ) : (
                                                getInitials(student)
                                            )}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2">
                                                <p className="text-sm font-semibold text-gray-900 truncate">
                                                    {student.user
                                                        ? `${student.user.firstName} ${student.user.lastName}`
                                                        : student.studentCode}
                                                </p>
                                                <span className="text-xs text-gray-400 font-mono flex-shrink-0">
                                                    {student.studentCode}
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-2 mt-0.5 text-xs text-gray-500">
                                                {student.currentClass && (
                                                    <span>
                                                        {student.currentClass.name}
                                                        {student.currentClass.section ? ` · ${student.currentClass.section}` : ''}
                                                    </span>
                                                )}
                                                {student.user?.email && (
                                                    <span className="truncate hidden sm:block">· {student.user.email}</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Status */}
                                        <Badge variant="outline" className={`text-xs flex-shrink-0 ${statusCfg.class}`}>
                                            {statusCfg.label}
                                        </Badge>

                                        {/* Actions */}
                                        <div className="flex items-center gap-1 flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <Button variant="ghost" size="icon"
                                                className="h-7 w-7 text-gray-400 hover:text-blue-600" asChild>
                                                <Link href={`${base}/students/${student.id}`}>
                                                    <Eye size={14} />
                                                </Link>
                                            </Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon"
                                                        className="h-7 w-7 text-gray-400 hover:text-gray-600">
                                                        <MoreVertical size={14} />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end" className="w-48">
                                                    <DropdownMenuItem asChild>
                                                        <Link href={`${base}/students/${student.id}`}>
                                                            <Eye size={14} className="mr-2" />
                                                            View profile
                                                        </Link>
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    {student.status !== 'ACTIVE' && (
                                                        <DropdownMenuItem
                                                            onClick={() => openStatusDialog(student, 'ACTIVE')}
                                                        >
                                                            <UserCheck size={14} className="mr-2" />
                                                            Mark as active
                                                        </DropdownMenuItem>
                                                    )}
                                                    {student.status !== 'SUSPENDED' && (
                                                        <DropdownMenuItem
                                                            onClick={() => openStatusDialog(student, 'SUSPENDED')}
                                                            className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                                        >
                                                            <UserX size={14} className="mr-2" />
                                                            Suspend
                                                        </DropdownMenuItem>
                                                    )}
                                                    {student.status !== 'GRADUATED' && (
                                                        <DropdownMenuItem
                                                            onClick={() => openStatusDialog(student, 'GRADUATED')}
                                                        >
                                                            <GraduationCap size={14} className="mr-2" />
                                                            Mark as graduated
                                                        </DropdownMenuItem>
                                                    )}
                                                    {student.status !== 'WITHDRAWN' && (
                                                        <DropdownMenuItem
                                                            onClick={() => openStatusDialog(student, 'WITHDRAWN')}
                                                        >
                                                            <UserX size={14} className="mr-2" />
                                                            Mark as withdrawn
                                                        </DropdownMenuItem>
                                                    )}
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem
                                                        onClick={() => { setSelected(student); setDeleteOpen(true) }}
                                                        className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                                    >
                                                        <Trash2 size={14} className="mr-2" />
                                                        Delete profile
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>

                                        {/* Always-visible view link on mobile */}
                                        <Link
                                            href={`${base}/students/${student.id}`}
                                            className="sm:hidden text-blue-600 flex-shrink-0"
                                        >
                                            <ArrowRight size={15} />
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
                        <span className="text-sm text-gray-500">
                            Page {page} of {totalPages} · {total} students
                        </span>
                        <div className="flex gap-2">
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}>Previous</Button>
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}>Next</Button>
                        </div>
                    </div>
                )}
            </div>

            {/* ── Create Dialog ── */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add student</DialogTitle>
                        <DialogDescription>
                            Link an existing user account to a student profile.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                User ID <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="Paste the user's UUID"
                                value={form.userId}
                                onChange={(e) => setForm((f) => ({ ...f, userId: e.target.value }))}
                                autoFocus
                                className="font-mono text-sm"
                            />
                            <p className="text-xs text-gray-500">
                                The user must already have an account in your organisation.
                            </p>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Student code{' '}
                                <span className="text-gray-400 font-normal text-xs">(auto-generated if blank)</span>
                            </label>
                            <Input
                                placeholder="e.g. KC/2025/001"
                                value={form.studentCode}
                                onChange={(e) => setForm((f) => ({ ...f, studentCode: e.target.value }))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Current class{' '}
                                <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Select
                                value={form.currentClassId}
                                onValueChange={(v) => setForm((f) => ({ ...f, currentClassId: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select class" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="">None</SelectItem>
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
                                Admission date{' '}
                                <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                type="date"
                                value={form.admittedAt}
                                onChange={(e) => setForm((f) => ({ ...f, admittedAt: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={submitting || !form.userId.trim()}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Add student
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Status Dialog ── */}
            <Dialog open={statusOpen} onOpenChange={setStatusOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Update student status</DialogTitle>
                        <DialogDescription>
                            Change status for{' '}
                            <strong>
                                {selected?.user
                                    ? `${selected.user.firstName} ${selected.user.lastName}`
                                    : selected?.studentCode}
                            </strong>
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                            <span className="text-sm text-gray-600">
                                {selected?.status} → <strong>{newStatus}</strong>
                            </span>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Note{' '}
                                <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                placeholder="Reason for status change..."
                                value={statusNote}
                                onChange={(e) => setStatusNote(e.target.value)}
                                autoFocus
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setStatusOpen(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleStatusUpdate}
                            disabled={submitting}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Update status
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Delete Dialog ── */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete student profile</DialogTitle>
                        <DialogDescription>This action cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
                            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-700">
                                This will permanently delete the student profile for{' '}
                                <strong>
                                    {selected?.user
                                        ? `${selected.user.firstName} ${selected.user.lastName}`
                                        : selected?.studentCode}
                                </strong>. Their user account will not be affected.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
                            Cancel
                        </Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting} className="gap-2">
                            {deleting && <RefreshCw size={14} className="animate-spin" />}
                            Delete profile
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
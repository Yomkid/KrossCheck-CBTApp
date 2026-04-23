'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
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
    ChevronRight,
    MoreVertical,
    Pencil,
    Trash2,
    RefreshCw,
    AlertCircle,
    X,
    Users,
    BookOpen,
    ArrowRight,
    Home,
    GripVertical,
    ToggleLeft,
    ToggleRight,
} from 'lucide-react'

// ─── Form ─────────────────────────────────────────────────────────────────────
interface ClassForm {
    name: string
    section: string
    level: string
    description: string
    order: string
    isActive: boolean
}

const EMPTY_FORM: ClassForm = {
    name: '',
    section: '',
    level: '',
    description: '',
    order: '',
    isActive: true,
}

// ─── Quick-add suggestions ────────────────────────────────────────────────────
const CLASS_PRESETS = [
    { group: 'Primary', items: ['Primary 1', 'Primary 2', 'Primary 3', 'Primary 4', 'Primary 5', 'Primary 6'] },
    { group: 'JSS', items: ['JSS 1', 'JSS 2', 'JSS 3'] },
    { group: 'SSS', items: ['SSS 1', 'SSS 2', 'SSS 3'] },
    { group: 'ND', items: ['ND 1', 'ND 2'] },
    { group: 'HND', items: ['HND 1', 'HND 2'] },
    { group: 'University', items: ['100 Level', '200 Level', '300 Level', '400 Level', '500 Level'] },
]

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function ClassesPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    // ─── State ───────────────────────────────────────────────────────────────────
    const [classes, setClasses] = useState<AcademicClass[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [filterActive, setFilterActive] = useState<boolean | undefined>(undefined)
    const [page, setPage] = useState(1)
    const pageSize = 30

    // Dialog state
    const [createOpen, setCreateOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [presetsOpen, setPresetsOpen] = useState(false)
    const [selectedClass, setSelectedClass] = useState<AcademicClass | null>(null)
    const [form, setForm] = useState<ClassForm>(EMPTY_FORM)
    const [submitting, setSubmitting] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [togglingId, setTogglingId] = useState<string | null>(null)

    // Preset bulk create state
    const [selectedPresets, setSelectedPresets] = useState<string[]>([])
    const [bulkCreating, setBulkCreating] = useState(false)

    const base = '/dashboard/academic-records'

    // ─── Fetch ───────────────────────────────────────────────────────────────────
    const fetchClasses = useCallback(async () => {
        if (!orgId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.classes.list(orgId, {
                search: search || undefined,
                isActive: filterActive,
                skip: (page - 1) * pageSize,
                take: pageSize,
            })
            setClasses(data.items)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load classes')
        } finally {
            setLoading(false)
        }
    }, [orgId, search, filterActive, page])

    useEffect(() => { fetchClasses() }, [fetchClasses])
    useEffect(() => { setPage(1) }, [search, filterActive])

    // ─── Create ───────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        if (!orgId || !form.name.trim()) {
            toast({ title: 'Class name is required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.classes.create(orgId, {
                name: form.name.trim(),
                section: form.section.trim() || undefined,
                level: form.level ? Number(form.level) : undefined,
                description: form.description.trim() || undefined,
                order: form.order ? Number(form.order) : undefined,
                isActive: form.isActive,
            })
            toast({ title: 'Class created', description: `"${form.name}" has been created.` })
            setCreateOpen(false)
            setForm(EMPTY_FORM)
            fetchClasses()
        } catch (err: any) {
            toast({
                title: 'Failed to create class',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Bulk create from presets ─────────────────────────────────────────────────
    const handleBulkCreate = async () => {
        if (!orgId || !selectedPresets.length) return
        setBulkCreating(true)
        try {
            let created = 0
            let failed = 0
            for (let i = 0; i < selectedPresets.length; i++) {
                try {
                    await academicRecordsService.classes.create(orgId, {
                        name: selectedPresets[i],
                        isActive: true,
                        order: classes.length + i + 1,
                    })
                    created++
                } catch {
                    failed++
                }
            }
            toast({
                title: `${created} class${created !== 1 ? 'es' : ''} created`,
                description: failed > 0 ? `${failed} already exist and were skipped.` : undefined,
            })
            setPresetsOpen(false)
            setSelectedPresets([])
            fetchClasses()
        } finally {
            setBulkCreating(false)
        }
    }

    // ─── Edit ─────────────────────────────────────────────────────────────────────
    const openEdit = (cls: AcademicClass) => {
        setSelectedClass(cls)
        setForm({
            name: cls.name,
            section: cls.section ?? '',
            level: cls.level ? String(cls.level) : '',
            description: cls.description ?? '',
            order: String(cls.order),
            isActive: cls.isActive,
        })
        setEditOpen(true)
    }

    const handleEdit = async () => {
        if (!orgId || !selectedClass || !form.name.trim()) return
        setSubmitting(true)
        try {
            await academicRecordsService.classes.update(orgId, selectedClass.id, {
                name: form.name.trim(),
                section: form.section.trim() || undefined,
                level: form.level ? Number(form.level) : undefined,
                description: form.description.trim() || undefined,
                order: form.order ? Number(form.order) : undefined,
                isActive: form.isActive,
            })
            toast({ title: 'Class updated' })
            setEditOpen(false)
            fetchClasses()
        } catch (err: any) {
            toast({
                title: 'Failed to update class',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Toggle active ────────────────────────────────────────────────────────────
    const handleToggleActive = async (cls: AcademicClass) => {
        if (!orgId) return
        setTogglingId(cls.id)
        try {
            await academicRecordsService.classes.update(orgId, cls.id, {
                isActive: !cls.isActive,
            })
            toast({
                title: cls.isActive ? 'Class deactivated' : 'Class activated',
            })
            fetchClasses()
        } catch (err: any) {
            toast({
                title: 'Failed to update class',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setTogglingId(null)
        }
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    const openDelete = (cls: AcademicClass) => {
        setSelectedClass(cls)
        setDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (!orgId || !selectedClass) return
        setDeleting(true)
        try {
            await academicRecordsService.classes.remove(orgId, selectedClass.id)
            toast({ title: 'Class deleted' })
            setDeleteOpen(false)
            fetchClasses()
        } catch (err: any) {
            toast({
                title: 'Failed to delete class',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
        }
    }

    const totalPages = Math.ceil(total / pageSize) || 1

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
                            <span className="text-gray-900 font-medium">Classes</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Classes</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage class levels, sections and subject assignments
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="outline"
                            onClick={() => setPresetsOpen(true)}
                            className="gap-2 text-sm hidden sm:flex"
                        >
                            <GripVertical size={15} />
                            Quick add
                        </Button>
                        <Button
                            onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            <Plus size={16} />
                            New Class
                        </Button>
                    </div>
                </div>
            </div>

            <div className="px-6 py-6 max-w-5xl mx-auto space-y-5">

                {/* ── Filters ── */}
                <div className="flex items-center gap-3 flex-wrap">
                    <div className="relative flex-1 max-w-sm">
                        <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <Input
                            placeholder="Search classes..."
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

                    {/* Active filter pills */}
                    <div className="flex items-center gap-2">
                        {[
                            { label: 'All', value: undefined },
                            { label: 'Active', value: true },
                            { label: 'Inactive', value: false },
                        ].map((f) => (
                            <button
                                key={String(f.value)}
                                onClick={() => setFilterActive(f.value)}
                                className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${filterActive === f.value
                                        ? 'bg-blue-600 text-white border-blue-600'
                                        : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                                    }`}
                            >
                                {f.label}
                            </button>
                        ))}
                    </div>

                    {!loading && (
                        <span className="text-sm text-gray-500 ml-auto">
                            {total} class{total !== 1 ? 'es' : ''}
                        </span>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={fetchClasses}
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
                        <Button variant="ghost" size="sm" onClick={fetchClasses}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">
                            Retry
                        </Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {[...Array(6)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
                                <div className="flex items-start justify-between">
                                    <Skeleton className="h-5 w-24" />
                                    <Skeleton className="h-5 w-16 rounded-full" />
                                </div>
                                <Skeleton className="h-4 w-32" />
                                <div className="flex gap-3 pt-1">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-4 w-20" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && classes.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <Home size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            {search ? 'No classes found' : 'No classes yet'}
                        </h3>
                        <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
                            {search
                                ? `No classes match "${search}".`
                                : 'Create your first class or use quick add to set up multiple classes at once.'}
                        </p>
                        {!search && (
                            <div className="flex items-center justify-center gap-3">
                                <Button
                                    variant="outline"
                                    onClick={() => setPresetsOpen(true)}
                                    className="gap-2"
                                >
                                    <GripVertical size={15} />
                                    Quick add
                                </Button>
                                <Button
                                    onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                                >
                                    <Plus size={15} />
                                    New class
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Classes grid ── */}
                {!loading && !error && classes.length > 0 && (
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {classes.map((cls) => (
                            <div
                                key={cls.id}
                                className={`bg-white border rounded-xl p-5 flex flex-col gap-3 transition-all ${cls.isActive
                                        ? 'border-gray-200 hover:border-gray-300'
                                        : 'border-gray-100 opacity-60'
                                    }`}
                            >
                                {/* Top row */}
                                <div className="flex items-start justify-between gap-2">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                                            <Home size={16} className="text-blue-600" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-gray-900 truncate">{cls.name}</p>
                                            {cls.section && (
                                                <p className="text-xs text-gray-500 truncate">{cls.section}</p>
                                            )}
                                        </div>
                                    </div>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon"
                                                className="h-7 w-7 text-gray-400 hover:text-gray-600 flex-shrink-0">
                                                <MoreVertical size={14} />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            <DropdownMenuItem onClick={() => openEdit(cls)}>
                                                <Pencil size={14} className="mr-2" /> Edit class
                                            </DropdownMenuItem>
                                            <DropdownMenuItem asChild>
                                                <Link href={`${base}/classes/${cls.id}`}>
                                                    <BookOpen size={14} className="mr-2" /> Manage subjects
                                                </Link>
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() => handleToggleActive(cls)}
                                                disabled={togglingId === cls.id}
                                            >
                                                {cls.isActive
                                                    ? <ToggleLeft size={14} className="mr-2" />
                                                    : <ToggleRight size={14} className="mr-2" />}
                                                {cls.isActive ? 'Deactivate' : 'Activate'}
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => openDelete(cls)}
                                                className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                            >
                                                <Trash2 size={14} className="mr-2" /> Delete class
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>

                                {/* Stats */}
                                <div className="flex items-center gap-3 text-xs text-gray-500">
                                    {cls.subjectCount !== undefined && (
                                        <span className="flex items-center gap-1">
                                            <BookOpen size={11} />
                                            {cls.subjectCount} subject{cls.subjectCount !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                    {cls.studentCount !== undefined && (
                                        <span className="flex items-center gap-1">
                                            <Users size={11} />
                                            {cls.studentCount} student{cls.studentCount !== 1 ? 's' : ''}
                                        </span>
                                    )}
                                    {cls.level && (
                                        <span className="ml-auto text-gray-400">Level {cls.level}</span>
                                    )}
                                </div>

                                {/* Footer */}
                                <div className="flex items-center justify-between pt-1 border-t border-gray-100">
                                    <Badge
                                        variant="outline"
                                        className={`text-xs ${cls.isActive
                                                ? 'text-green-700 bg-green-50 border-green-200'
                                                : 'text-gray-500 bg-gray-50 border-gray-200'
                                            }`}
                                    >
                                        {cls.isActive ? 'Active' : 'Inactive'}
                                    </Badge>
                                    <Link
                                        href={`${base}/classes/${cls.id}`}
                                        className="flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium"
                                    >
                                        Subjects <ArrowRight size={11} />
                                    </Link>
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
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                                disabled={page === 1}>
                                Previous
                            </Button>
                            <Button variant="outline" size="sm"
                                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                                disabled={page === totalPages}>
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
                        <DialogTitle>Create class</DialogTitle>
                        <DialogDescription>
                            Add a new class to your organisation.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Class name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="e.g. SS1, 100 Level, ND 1"
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">
                                    Section <span className="text-gray-400 font-normal text-xs">(optional)</span>
                                </label>
                                <Input
                                    placeholder="e.g. Science, Art"
                                    value={form.section}
                                    onChange={(e) => setForm((f) => ({ ...f, section: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">
                                    Level <span className="text-gray-400 font-normal text-xs">(optional)</span>
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    placeholder="e.g. 1"
                                    value={form.level}
                                    onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Description <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                placeholder="e.g. Senior Secondary School 1"
                                value={form.description}
                                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Display order{' '}
                                <span className="text-gray-400 font-normal text-xs">(auto if blank)</span>
                            </label>
                            <Input
                                type="number"
                                min={1}
                                placeholder={String(classes.length + 1)}
                                value={form.order}
                                onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                                className="w-28"
                            />
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 accent-blue-600"
                            />
                            <span className="text-sm text-gray-700">Active</span>
                        </label>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>
                            Cancel
                        </Button>
                        <Button
                            onClick={handleCreate}
                            disabled={submitting || !form.name.trim()}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Create class
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Edit Dialog ── */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit class</DialogTitle>
                        <DialogDescription>
                            Update details for <strong>{selectedClass?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Class name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                autoFocus
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Section</label>
                                <Input
                                    placeholder="e.g. Science"
                                    value={form.section}
                                    onChange={(e) => setForm((f) => ({ ...f, section: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Level</label>
                                <Input
                                    type="number"
                                    min={1}
                                    value={form.level}
                                    onChange={(e) => setForm((f) => ({ ...f, level: e.target.value }))}
                                />
                            </div>
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Description</label>
                            <Input
                                value={form.description}
                                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Display order</label>
                            <Input
                                type="number"
                                min={1}
                                value={form.order}
                                onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                                className="w-28"
                            />
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 accent-blue-600"
                            />
                            <span className="text-sm text-gray-700">Active</span>
                        </label>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditOpen(false)} disabled={submitting}>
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

            {/* ── Quick add presets Dialog ── */}
            <Dialog open={presetsOpen} onOpenChange={setPresetsOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Quick add classes</DialogTitle>
                        <DialogDescription>
                            Select the classes you want to create. Already existing classes will be skipped.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-2 max-h-[60vh] overflow-y-auto pr-1">
                        {CLASS_PRESETS.map((group) => (
                            <div key={group.group}>
                                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                                    {group.group}
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {group.items.map((name) => {
                                        const selected = selectedPresets.includes(name)
                                        const exists = classes.some((c) => c.name === name)
                                        return (
                                            <button
                                                key={name}
                                                disabled={exists}
                                                onClick={() =>
                                                    setSelectedPresets((prev) =>
                                                        selected
                                                            ? prev.filter((p) => p !== name)
                                                            : [...prev, name],
                                                    )
                                                }
                                                className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${exists
                                                        ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                                                        : selected
                                                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                                                    }`}
                                            >
                                                {exists ? (
                                                    <span className="line-through">{name}</span>
                                                ) : (
                                                    name
                                                )}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                    {selectedPresets.length > 0 && (
                        <div className="border-t border-gray-100 pt-3">
                            <p className="text-sm text-gray-600">
                                <strong>{selectedPresets.length}</strong> class{selectedPresets.length !== 1 ? 'es' : ''} selected:{' '}
                                <span className="text-gray-500">{selectedPresets.join(', ')}</span>
                            </p>
                        </div>
                    )}
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => { setPresetsOpen(false); setSelectedPresets([]) }}
                            disabled={bulkCreating}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleBulkCreate}
                            disabled={bulkCreating || !selectedPresets.length}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {bulkCreating && <RefreshCw size={14} className="animate-spin" />}
                            Create {selectedPresets.length > 0 ? selectedPresets.length : ''} class{selectedPresets.length !== 1 ? 'es' : ''}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Delete Dialog ── */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete class</DialogTitle>
                        <DialogDescription>This action cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
                            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-700">
                                Are you sure you want to delete{' '}
                                <strong>"{selectedClass?.name}"</strong>? Classes with
                                enrolled students cannot be deleted.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>
                            Cancel
                        </Button>
                        <Button
                            variant="destructive"
                            onClick={handleDelete}
                            disabled={deleting}
                            className="gap-2"
                        >
                            {deleting && <RefreshCw size={14} className="animate-spin" />}
                            Delete class
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
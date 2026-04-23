'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    AcademicSubject,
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
    BookOpen,
    GripVertical,
    ToggleLeft,
    ToggleRight,
    Hash,
    School,
} from 'lucide-react'

// ─── Form ─────────────────────────────────────────────────────────────────────
interface SubjectForm {
    name: string
    code: string
    description: string
    isActive: boolean
}

const EMPTY_FORM: SubjectForm = {
    name: '',
    code: '',
    description: '',
    isActive: true,
}

// ─── Subject presets ──────────────────────────────────────────────────────────
const SUBJECT_PRESETS = [
    {
        group: 'Core',
        items: [
            { name: 'Mathematics', code: 'MTH' },
            { name: 'English Language', code: 'ENG' },
            { name: 'Civic Education', code: 'CIV' },
            { name: 'Physical Education', code: 'PHE' },
        ],
    },
    {
        group: 'Sciences',
        items: [
            { name: 'Biology', code: 'BIO' },
            { name: 'Chemistry', code: 'CHE' },
            { name: 'Physics', code: 'PHY' },
            { name: 'Further Mathematics', code: 'FMT' },
            { name: 'Agricultural Science', code: 'AGR' },
            { name: 'Computer Studies', code: 'CST' },
        ],
    },
    {
        group: 'Arts & Humanities',
        items: [
            { name: 'Literature in English', code: 'LIT' },
            { name: 'Government', code: 'GOV' },
            { name: 'History', code: 'HIS' },
            { name: 'Christian Religious Studies', code: 'CRS' },
            { name: 'Islamic Religious Studies', code: 'IRS' },
            { name: 'Yoruba', code: 'YRB' },
            { name: 'Igbo', code: 'IGB' },
            { name: 'Hausa', code: 'HAS' },
        ],
    },
    {
        group: 'Commercial',
        items: [
            { name: 'Economics', code: 'ECO' },
            { name: 'Commerce', code: 'COM' },
            { name: 'Accounting', code: 'ACC' },
            { name: 'Business Studies', code: 'BST' },
            { name: 'Office Practice', code: 'OFP' },
        ],
    },
    {
        group: 'Vocational',
        items: [
            { name: 'Home Economics', code: 'HEC' },
            { name: 'Fine Arts', code: 'ART' },
            { name: 'Music', code: 'MUS' },
            { name: 'Technical Drawing', code: 'TDR' },
            { name: 'Food & Nutrition', code: 'FDN' },
        ],
    },
]

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function SubjectsPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    // ─── State ───────────────────────────────────────────────────────────────────
    const [subjects, setSubjects] = useState<AcademicSubject[]>([])
    const [total, setTotal] = useState(0)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)
    const [search, setSearch] = useState('')
    const [filterActive, setFilterActive] = useState<boolean | undefined>(undefined)
    const [page, setPage] = useState(1)
    const pageSize = 40

    // Dialog state
    const [createOpen, setCreateOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [presetsOpen, setPresetsOpen] = useState(false)
    const [bulkOpen, setBulkOpen] = useState(false)
    const [selectedSubject, setSelectedSubject] = useState<AcademicSubject | null>(null)
    const [form, setForm] = useState<SubjectForm>(EMPTY_FORM)
    const [submitting, setSubmitting] = useState(false)
    const [deleting, setDeleting] = useState(false)
    const [togglingId, setTogglingId] = useState<string | null>(null)

    // Preset bulk state
    const [selectedPresets, setSelectedPresets] = useState<
        Array<{ name: string; code: string }>
    >([])
    const [bulkCreating, setBulkCreating] = useState(false)

    // Bulk text entry state
    const [bulkText, setBulkText] = useState('')
    const [bulkSubmitting, setBulkSubmitting] = useState(false)

    const base = '/dashboard/academic-records'

    // ─── Fetch ───────────────────────────────────────────────────────────────────
    const fetchSubjects = useCallback(async () => {
        if (!orgId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.subjects.list(orgId, {
                search: search || undefined,
                isActive: filterActive,
                skip: (page - 1) * pageSize,
                take: pageSize,
            })
            setSubjects(data.items)
            setTotal(data.total)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load subjects')
        } finally {
            setLoading(false)
        }
    }, [orgId, search, filterActive, page])

    useEffect(() => { fetchSubjects() }, [fetchSubjects])
    useEffect(() => { setPage(1) }, [search, filterActive])

    // ─── Create ───────────────────────────────────────────────────────────────────
    const handleCreate = async () => {
        if (!orgId || !form.name.trim()) {
            toast({ title: 'Subject name is required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.subjects.create(orgId, {
                name: form.name.trim(),
                code: form.code.trim() || undefined,
                description: form.description.trim() || undefined,
                isActive: form.isActive,
            })
            toast({
                title: 'Subject created',
                description: `"${form.name}" has been added.`,
            })
            setCreateOpen(false)
            setForm(EMPTY_FORM)
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Failed to create subject',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Bulk create from presets ─────────────────────────────────────────────────
    const handleBulkFromPresets = async () => {
        if (!orgId || !selectedPresets.length) return
        setBulkCreating(true)
        try {
            const result = await academicRecordsService.subjects.bulkCreate(
                orgId,
                selectedPresets.map((p) => ({
                    name: p.name,
                    code: p.code,
                    isActive: true,
                })),
            )
            toast({
                title: `${result.created} subject${result.created !== 1 ? 's' : ''} created`,
                description:
                    result.errors.length > 0
                        ? `${result.errors.length} skipped (already exist).`
                        : undefined,
            })
            setPresetsOpen(false)
            setSelectedPresets([])
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Bulk create failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setBulkCreating(false)
        }
    }

    // ─── Bulk create from text ────────────────────────────────────────────────────
    const handleBulkFromText = async () => {
        if (!orgId || !bulkText.trim()) return

        // Parse: each line = "Subject Name, CODE" or just "Subject Name"
        const lines = bulkText
            .split('\n')
            .map((l) => l.trim())
            .filter(Boolean)

        const entries = lines.map((line) => {
            const [name, code] = line.split(',').map((s) => s.trim())
            return { name, code: code || undefined, isActive: true }
        })

        if (!entries.length) return

        setBulkSubmitting(true)
        try {
            const result = await academicRecordsService.subjects.bulkCreate(orgId, entries)
            toast({
                title: `${result.created} subject${result.created !== 1 ? 's' : ''} created`,
                description:
                    result.errors.length > 0
                        ? `${result.errors.length} failed or already exist.`
                        : undefined,
            })
            setBulkOpen(false)
            setBulkText('')
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Bulk create failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setBulkSubmitting(false)
        }
    }

    // ─── Edit ─────────────────────────────────────────────────────────────────────
    const openEdit = (subject: AcademicSubject) => {
        setSelectedSubject(subject)
        setForm({
            name: subject.name,
            code: subject.code ?? '',
            description: subject.description ?? '',
            isActive: subject.isActive,
        })
        setEditOpen(true)
    }

    const handleEdit = async () => {
        if (!orgId || !selectedSubject || !form.name.trim()) return
        setSubmitting(true)
        try {
            await academicRecordsService.subjects.update(orgId, selectedSubject.id, {
                name: form.name.trim(),
                code: form.code.trim() || undefined,
                description: form.description.trim() || undefined,
                isActive: form.isActive,
            })
            toast({ title: 'Subject updated' })
            setEditOpen(false)
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Failed to update subject',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    // ─── Toggle status ────────────────────────────────────────────────────────────
    const handleToggle = async (subject: AcademicSubject) => {
        if (!orgId) return
        setTogglingId(subject.id)
        try {
            await academicRecordsService.subjects.toggleStatus(orgId, subject.id)
            toast({
                title: subject.isActive ? 'Subject deactivated' : 'Subject activated',
            })
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Failed to update subject',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setTogglingId(null)
        }
    }

    // ─── Delete ───────────────────────────────────────────────────────────────────
    const openDelete = (subject: AcademicSubject) => {
        setSelectedSubject(subject)
        setDeleteOpen(true)
    }

    const handleDelete = async () => {
        if (!orgId || !selectedSubject) return
        setDeleting(true)
        try {
            await academicRecordsService.subjects.remove(orgId, selectedSubject.id)
            toast({ title: 'Subject deleted' })
            setDeleteOpen(false)
            fetchSubjects()
        } catch (err: any) {
            toast({
                title: 'Failed to delete subject',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
        }
    }

    // ─── Preset toggle helper ─────────────────────────────────────────────────────
    const togglePreset = (item: { name: string; code: string }) => {
        setSelectedPresets((prev: Array<{ name: string; code: string }>) => {
            const exists = prev.some((p) => p.name === item.name)
            return exists
            ? prev.filter((p) => p.name !== item.name)
            : [...prev, item]
        })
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
                            <span className="text-gray-900 font-medium">Subjects</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Subjects</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Manage your subject catalogue and assign teachers per class
                        </p>
                    </div>

                    <div className="flex items-center gap-2">
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="outline" className="gap-2 text-sm hidden sm:flex">
                                    <GripVertical size={15} />
                                    Bulk add
                                </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-44">
                                <DropdownMenuItem onClick={() => setPresetsOpen(true)}>
                                    <School size={14} className="mr-2" />
                                    From presets
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => setBulkOpen(true)}>
                                    <Hash size={14} className="mr-2" />
                                    Paste a list
                                </DropdownMenuItem>
                            </DropdownMenuContent>
                        </DropdownMenu>

                        <Button
                            onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            <Plus size={16} />
                            New Subject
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
                            placeholder="Search by name or code..."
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
                            {total} subject{total !== 1 ? 's' : ''}
                        </span>
                    )}
                    <Button
                        variant="ghost"
                        size="icon"
                        onClick={fetchSubjects}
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
                            onClick={fetchSubjects}
                            className="text-red-600 hover:bg-red-100 h-auto py-0"
                        >
                            Retry
                        </Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {[...Array(9)].map((_, i) => (
                            <div
                                key={i}
                                className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3"
                            >
                                <Skeleton className="w-9 h-9 rounded-lg flex-shrink-0" />
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-32" />
                                    <Skeleton className="h-3 w-16" />
                                </div>
                                <Skeleton className="h-5 w-14 rounded-full" />
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty ── */}
                {!loading && !error && subjects.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <BookOpen size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            {search ? 'No subjects found' : 'No subjects yet'}
                        </h3>
                        <p className="text-sm text-gray-500 mb-5 max-w-xs mx-auto">
                            {search
                                ? `No subjects match "${search}".`
                                : 'Add subjects individually or use bulk add to set up your catalogue quickly.'}
                        </p>
                        {!search && (
                            <div className="flex items-center justify-center gap-3 flex-wrap">
                                <Button
                                    variant="outline"
                                    onClick={() => setPresetsOpen(true)}
                                    className="gap-2"
                                >
                                    <School size={15} />
                                    From presets
                                </Button>
                                <Button
                                    variant="outline"
                                    onClick={() => setBulkOpen(true)}
                                    className="gap-2"
                                >
                                    <Hash size={15} />
                                    Paste a list
                                </Button>
                                <Button
                                    onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                                >
                                    <Plus size={15} />
                                    New subject
                                </Button>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Subjects grid ── */}
                {!loading && !error && subjects.length > 0 && (
                    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {subjects.map((subject) => (
                            <div
                                key={subject.id}
                                className={`bg-white border rounded-xl p-4 flex items-center gap-3 transition-all group ${subject.isActive
                                        ? 'border-gray-200 hover:border-gray-300'
                                        : 'border-gray-100 opacity-55'
                                    }`}
                            >
                                {/* Icon */}
                                <div className="w-9 h-9 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center flex-shrink-0">
                                    <BookOpen size={15} className="text-blue-600" />
                                </div>

                                {/* Name + code */}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm font-semibold text-gray-900 truncate">
                                        {subject.name}
                                    </p>
                                    <div className="flex items-center gap-2 mt-0.5">
                                        {subject.code && (
                                            <span className="text-xs text-gray-400 font-mono">
                                                {subject.code}
                                            </span>
                                        )}
                                        {subject.classCount !== undefined && subject.classCount > 0 && (
                                            <span className="text-xs text-gray-400">
                                                · {subject.classCount} class{subject.classCount !== 1 ? 'es' : ''}
                                            </span>
                                        )}
                                    </div>
                                </div>

                                {/* Status badge + menu */}
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                    <Badge
                                        variant="outline"
                                        className={`text-xs ${subject.isActive
                                                ? 'text-green-700 bg-green-50 border-green-200'
                                                : 'text-gray-400 bg-gray-50 border-gray-200'
                                            }`}
                                    >
                                        {subject.isActive ? 'Active' : 'Inactive'}
                                    </Badge>

                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                className="h-7 w-7 text-gray-400 hover:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <MoreVertical size={13} />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-44">
                                            <DropdownMenuItem onClick={() => openEdit(subject)}>
                                                <Pencil size={14} className="mr-2" />
                                                Edit subject
                                            </DropdownMenuItem>
                                            <DropdownMenuItem
                                                onClick={() => handleToggle(subject)}
                                                disabled={togglingId === subject.id}
                                            >
                                                {subject.isActive
                                                    ? <ToggleLeft size={14} className="mr-2" />
                                                    : <ToggleRight size={14} className="mr-2" />}
                                                {subject.isActive ? 'Deactivate' : 'Activate'}
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => openDelete(subject)}
                                                className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                            >
                                                <Trash2 size={14} className="mr-2" />
                                                Delete subject
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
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
                        <DialogTitle>Create subject</DialogTitle>
                        <DialogDescription>
                            Add a new subject to your organisation's catalogue.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Subject name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="e.g. Mathematics"
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                autoFocus
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Subject code{' '}
                                <span className="text-gray-400 font-normal text-xs">
                                    (letters & numbers only)
                                </span>
                            </label>
                            <Input
                                placeholder="e.g. MTH"
                                value={form.code}
                                onChange={(e) =>
                                    setForm((f) => ({
                                        ...f,
                                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                                    }))
                                }
                                maxLength={20}
                                className="font-mono uppercase"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Description{' '}
                                <span className="text-gray-400 font-normal text-xs">(optional)</span>
                            </label>
                            <Input
                                placeholder="e.g. Core mathematics for SS1–SS3"
                                value={form.description}
                                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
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
                            Create subject
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Edit Dialog ── */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit subject</DialogTitle>
                        <DialogDescription>
                            Update details for <strong>{selectedSubject?.name}</strong>.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Subject name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                onKeyDown={(e) => e.key === 'Enter' && handleEdit()}
                                autoFocus
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Subject code
                            </label>
                            <Input
                                value={form.code}
                                onChange={(e) =>
                                    setForm((f) => ({
                                        ...f,
                                        code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''),
                                    }))
                                }
                                maxLength={20}
                                className="font-mono uppercase"
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Description</label>
                            <Input
                                value={form.description}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, description: e.target.value }))
                                }
                            />
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input
                                type="checkbox"
                                checked={form.isActive}
                                onChange={(e) =>
                                    setForm((f) => ({ ...f, isActive: e.target.checked }))
                                }
                                className="w-4 h-4 rounded border-gray-300 accent-blue-600"
                            />
                            <span className="text-sm text-gray-700">Active</span>
                        </label>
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

            {/* ── Presets Dialog ── */}
            <Dialog open={presetsOpen} onOpenChange={setPresetsOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Add from presets</DialogTitle>
                        <DialogDescription>
                            Select subjects to add. Already existing subjects will be skipped.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-5 py-2 max-h-[55vh] overflow-y-auto pr-1">
                        {SUBJECT_PRESETS.map((group) => (
                            <div key={group.group}>
                                <div className="flex items-center justify-between mb-2">
                                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                                        {group.group}
                                    </p>
                                    <button
                                        onClick={() => {
                                            const allSelected = group.items.every((item) =>
                                                selectedPresets.some((p: { name: string; code: string }) => p.name === item.name),
                                            )
                                            if (allSelected) {
                                                setSelectedPresets((prev: Array<{ name: string; code: string }>) =>
                                                    prev.filter(
                                                        (p: { name: string; code: string }) => !group.items.some((i) => i.name === p.name),
                                                    ),
                                                )
                                            } else {
                                                const toAdd = group.items.filter(
                                                    (item) =>
                                                        !selectedPresets.some((p: { name: string; code: string }) => p.name === item.name) &&
                                                        !subjects.some((s: AcademicSubject) => s.name === item.name),
                                                )
                                                setSelectedPresets((prev: Array<{ name: string; code: string }>) => [...prev, ...toAdd])
                                            }
                                        }}
                                        className="text-xs text-blue-600 hover:text-blue-700"
                                    >
                                        {group.items.every((item) =>
                                            selectedPresets.some((p: { name: string; code: string }) => p.name === item.name),
                                        )
                                            ? 'Deselect all'
                                            : 'Select all'}
                                    </button>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {group.items.map((item) => {
                                        const selected = selectedPresets.some(
                                            (p: { name: string; code: string }) => p.name === item.name,
                                        )
                                        const exists = subjects.some((s: AcademicSubject) => s.name === item.name)
                                        return (
                                            <button
                                                key={item.name}
                                                disabled={exists}
                                                onClick={() => togglePreset(item)}
                                                className={`text-sm px-3 py-1.5 rounded-lg border transition-colors ${exists
                                                        ? 'border-gray-100 bg-gray-50 text-gray-300 cursor-not-allowed'
                                                        : selected
                                                            ? 'border-blue-500 bg-blue-50 text-blue-700'
                                                            : 'border-gray-200 bg-white text-gray-700 hover:border-blue-300'
                                                    }`}
                                            >
                                                {exists ? (
                                                    <span className="line-through">{item.name}</span>
                                                ) : (
                                                    <span>
                                                        {item.name}
                                                        {item.code && (
                                                            <span className="ml-1.5 text-xs opacity-60 font-mono">
                                                                {item.code}
                                                            </span>
                                                        )}
                                                    </span>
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
                                <strong>{selectedPresets.length}</strong> subject
                                {selectedPresets.length !== 1 ? 's' : ''} selected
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
                            onClick={handleBulkFromPresets}
                            disabled={bulkCreating || !selectedPresets.length}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {bulkCreating && <RefreshCw size={14} className="animate-spin" />}
                            Add {selectedPresets.length > 0 ? selectedPresets.length : ''}{' '}
                            subject{selectedPresets.length !== 1 ? 's' : ''}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Bulk text Dialog ── */}
            <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Paste a list</DialogTitle>
                        <DialogDescription>
                            One subject per line. Optionally add a code after a comma.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-3 py-2">
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3 text-xs text-gray-500 font-mono leading-relaxed">
                            Mathematics, MTH<br />
                            English Language, ENG<br />
                            Biology<br />
                            Chemistry, CHE
                        </div>
                        <textarea
                            value={bulkText}
                            onChange={(e) => setBulkText(e.target.value)}
                            placeholder={
                                'Mathematics, MTH\nEnglish Language, ENG\nBiology\nChemistry, CHE'
                            }
                            rows={8}
                            autoFocus
                            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-mono resize-none focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        {bulkText.trim() && (
                            <p className="text-xs text-gray-500">
                                {bulkText.split('\n').filter((l) => l.trim()).length} subject
                                {bulkText.split('\n').filter((l) => l.trim()).length !== 1
                                    ? 's'
                                    : ''}{' '}
                                to create
                            </p>
                        )}
                    </div>
                    <DialogFooter>
                        <Button
                            variant="outline"
                            onClick={() => { setBulkOpen(false); setBulkText('') }}
                            disabled={bulkSubmitting}
                        >
                            Cancel
                        </Button>
                        <Button
                            onClick={handleBulkFromText}
                            disabled={bulkSubmitting || !bulkText.trim()}
                            className="bg-blue-600 hover:bg-blue-700 gap-2"
                        >
                            {bulkSubmitting && <RefreshCw size={14} className="animate-spin" />}
                            Create subjects
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Delete Dialog ── */}
            <Dialog open={deleteOpen} onOpenChange={setDeleteOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Delete subject</DialogTitle>
                        <DialogDescription>This action cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
                            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-700">
                                Are you sure you want to delete{' '}
                                <strong>"{selectedSubject?.name}"</strong>? Subjects assigned
                                to one or more classes cannot be deleted — remove them from
                                all classes first.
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
                            Delete subject
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
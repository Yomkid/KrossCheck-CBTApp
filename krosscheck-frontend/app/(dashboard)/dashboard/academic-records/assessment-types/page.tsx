'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    AssessmentType,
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
    ChevronRight,
    MoreVertical,
    Pencil,
    Trash2,
    RefreshCw,
    AlertCircle,
    ClipboardList,
    Info,
} from 'lucide-react'

// ─── Type options ─────────────────────────────────────────────────────────────
const TYPE_OPTIONS = [
    { value: 'ca', label: 'Continuous Assessment (CA)' },
    { value: 'exam', label: 'Examination' },
    { value: 'test', label: 'Test' },
    { value: 'assignment', label: 'Assignment' },
    { value: 'project', label: 'Project' },
    { value: 'practical', label: 'Practical' },
]

// ─── Presets ──────────────────────────────────────────────────────────────────
const PRESETS = [
    { name: 'CA', type: 'ca', maxScore: 40, weight: 1, order: 1 },
    { name: 'Exam', type: 'exam', maxScore: 60, weight: 1, order: 2 },
]

// ─── Form ─────────────────────────────────────────────────────────────────────
interface ATForm {
    name: string
    type: string
    maxScore: string
    weight: string
    order: string
    isActive: boolean
}

const EMPTY_FORM: ATForm = {
    name: '',
    type: 'ca',
    maxScore: '',
    weight: '1',
    order: '',
    isActive: true,
}

export default function AssessmentTypesPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    const [types, setTypes] = useState<AssessmentType[]>([])
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const [createOpen, setCreateOpen] = useState(false)
    const [editOpen, setEditOpen] = useState(false)
    const [deleteOpen, setDeleteOpen] = useState(false)
    const [selected, setSelected] = useState<AssessmentType | null>(null)
    const [form, setForm] = useState<ATForm>(EMPTY_FORM)
    const [submitting, setSubmitting] = useState(false)
    const [deleting, setDeleting] = useState(false)

    const base = '/dashboard/academic-records'

    const fetchTypes = useCallback(async () => {
        if (!orgId) return
        setLoading(true)
        setError(null)
        try {
            const data = await academicRecordsService.assessmentTypes.list(orgId)
            setTypes(data)
        } catch (err: any) {
            setError(err?.response?.data?.message || 'Failed to load assessment types')
        } finally {
            setLoading(false)
        }
    }, [orgId])

    useEffect(() => { fetchTypes() }, [fetchTypes])

    const handleCreate = async () => {
        if (!orgId || !form.name.trim() || !form.maxScore) {
            toast({ title: 'Name and max score are required', variant: 'destructive' })
            return
        }
        setSubmitting(true)
        try {
            await academicRecordsService.assessmentTypes.create(orgId, {
                name: form.name.trim(),
                type: form.type,
                maxScore: Number(form.maxScore),
                weight: form.weight ? Number(form.weight) : 1,
                order: form.order ? Number(form.order) : undefined,
                isActive: form.isActive,
            })
            toast({ title: 'Assessment type created' })
            setCreateOpen(false)
            setForm(EMPTY_FORM)
            fetchTypes()
        } catch (err: any) {
            toast({
                title: 'Failed to create',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    const openEdit = (t: AssessmentType) => {
        setSelected(t)
        setForm({
            name: t.name,
            type: t.type,
            maxScore: String(t.maxScore),
            weight: String(t.weight),
            order: String(t.order),
            isActive: t.isActive,
        })
        setEditOpen(true)
    }

    const handleEdit = async () => {
        if (!orgId || !selected) return
        setSubmitting(true)
        try {
            await academicRecordsService.assessmentTypes.update(orgId, selected.id, {
                name: form.name.trim(),
                type: form.type,
                maxScore: Number(form.maxScore),
                weight: Number(form.weight),
                order: Number(form.order),
                isActive: form.isActive,
            })
            toast({ title: 'Assessment type updated' })
            setEditOpen(false)
            fetchTypes()
        } catch (err: any) {
            toast({
                title: 'Failed to update',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSubmitting(false)
        }
    }

    const handleDelete = async () => {
        if (!orgId || !selected) return
        setDeleting(true)
        try {
            await academicRecordsService.assessmentTypes.remove(orgId, selected.id)
            toast({ title: 'Assessment type deleted' })
            setDeleteOpen(false)
            fetchTypes()
        } catch (err: any) {
            toast({
                title: 'Failed to delete',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setDeleting(false)
        }
    }

    // Quick-create from preset
    const handlePreset = async (preset: typeof PRESETS[0]) => {
        if (!orgId) return
        try {
            await academicRecordsService.assessmentTypes.create(orgId, preset)
            toast({ title: `"${preset.name}" created` })
            fetchTypes()
        } catch (err: any) {
            toast({
                title: 'Failed',
                description: err?.response?.data?.message || 'May already exist',
                variant: 'destructive',
            })
        }
    }

    const totalScore = types.filter((t) => t.isActive).reduce((s, t) => s + t.maxScore, 0)

    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700">Academic Records</Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Assessment Types</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Assessment Types</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Configure how student scores are structured (CA, Exam, Tests)
                        </p>
                    </div>
                    <Button
                        onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                        className="bg-blue-600 hover:bg-blue-700 gap-2"
                    >
                        <Plus size={16} />
                        Add Type
                    </Button>
                </div>
            </div>

            <div className="px-6 py-6 max-w-3xl mx-auto space-y-6">

                {/* ── Total score callout ── */}
                {!loading && types.length > 0 && (
                    <div className={`flex items-center justify-between px-5 py-3.5 rounded-xl border ${totalScore === 100
                            ? 'bg-green-50 border-green-200'
                            : 'bg-amber-50 border-amber-200'
                        }`}>
                        <div className="flex items-center gap-2">
                            <Info size={15} className={totalScore === 100 ? 'text-green-600' : 'text-amber-600'} />
                            <span className={`text-sm font-medium ${totalScore === 100 ? 'text-green-800' : 'text-amber-800'}`}>
                                Total active score: <strong>{totalScore}</strong> / 100
                            </span>
                        </div>
                        {totalScore !== 100 && (
                            <span className="text-xs text-amber-700">
                                Should add up to 100 for correct percentage calculation
                            </span>
                        )}
                    </div>
                )}

                {/* ── Error ── */}
                {error && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{error}</div>
                        <Button variant="ghost" size="sm" onClick={fetchTypes}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">Retry</Button>
                    </div>
                )}

                {/* ── Loading ── */}
                {loading && (
                    <div className="space-y-3">
                        {[...Array(2)].map((_, i) => (
                            <div key={i} className="bg-white border border-gray-200 rounded-xl p-5">
                                <div className="flex items-center justify-between">
                                    <div className="space-y-2">
                                        <Skeleton className="h-5 w-24" />
                                        <Skeleton className="h-4 w-40" />
                                    </div>
                                    <Skeleton className="h-8 w-16 rounded-lg" />
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* ── Empty with presets ── */}
                {!loading && !error && types.length === 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl p-10 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <ClipboardList size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">No assessment types yet</h3>
                        <p className="text-sm text-gray-500 mb-6 max-w-xs mx-auto">
                            Set up how student scores are structured. Most schools use CA (40) + Exam (60) = 100.
                        </p>
                        <div className="flex items-center justify-center gap-3 flex-wrap">
                            {PRESETS.map((p) => (
                                <Button key={p.name} variant="outline" onClick={() => handlePreset(p)} className="gap-2">
                                    <Plus size={14} />
                                    Add {p.name} ({p.maxScore})
                                </Button>
                            ))}
                            <Button
                                onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                                className="bg-blue-600 hover:bg-blue-700 gap-2"
                            >
                                <Plus size={14} />
                                Custom type
                            </Button>
                        </div>
                    </div>
                )}

                {/* ── Types list ── */}
                {!loading && !error && types.length > 0 && (
                    <div className="space-y-3">
                        {types
                            .sort((a, b) => a.order - b.order)
                            .map((t) => (
                                <div key={t.id}
                                    className={`bg-white border rounded-xl p-5 flex items-center gap-4 transition-all ${t.isActive ? 'border-gray-200' : 'border-gray-100 opacity-60'
                                        }`}
                                >
                                    {/* Order */}
                                    <div className="w-8 h-8 rounded-lg bg-blue-50 border border-blue-100 flex items-center justify-center text-sm font-semibold text-blue-600 flex-shrink-0">
                                        {t.order}
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                            <p className="font-semibold text-gray-900">{t.name}</p>
                                            <Badge variant="outline" className="text-xs text-gray-500 border-gray-200">
                                                {TYPE_OPTIONS.find((o) => o.value === t.type)?.label ?? t.type}
                                            </Badge>
                                            {!t.isActive && (
                                                <Badge variant="outline" className="text-xs text-gray-400 border-gray-200">
                                                    Inactive
                                                </Badge>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-500">
                                            <span>Max score: <strong className="text-gray-900">{t.maxScore}</strong></span>
                                            <span>Weight: <strong className="text-gray-900">{t.weight}×</strong></span>
                                        </div>
                                    </div>

                                    {/* Score bar */}
                                    <div className="hidden sm:block w-32">
                                        <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                                            <span>{t.maxScore}</span>
                                            <span>/ 100</span>
                                        </div>
                                        <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                            <div
                                                className="h-full bg-blue-500 rounded-full"
                                                style={{ width: `${Math.min(100, (t.maxScore / 100) * 100)}%` }}
                                            />
                                        </div>
                                    </div>

                                    {/* Menu */}
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon"
                                                className="h-8 w-8 text-gray-400 hover:text-gray-600 flex-shrink-0">
                                                <MoreVertical size={15} />
                                            </Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-40">
                                            <DropdownMenuItem onClick={() => openEdit(t)}>
                                                <Pencil size={14} className="mr-2" /> Edit
                                            </DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <DropdownMenuItem
                                                onClick={() => { setSelected(t); setDeleteOpen(true) }}
                                                className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                            >
                                                <Trash2 size={14} className="mr-2" /> Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            ))}

                        {/* Add another */}
                        <button
                            onClick={() => { setForm(EMPTY_FORM); setCreateOpen(true) }}
                            className="w-full flex items-center justify-center gap-2 py-3 border border-dashed border-gray-300 rounded-xl text-sm text-gray-500 hover:border-blue-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                        >
                            <Plus size={15} />
                            Add another assessment type
                        </button>
                    </div>
                )}
            </div>

            {/* ── Create Dialog ── */}
            <Dialog open={createOpen} onOpenChange={setCreateOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Add assessment type</DialogTitle>
                        <DialogDescription>
                            Define a scoring component like CA, Exam or Test.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">
                                Name <span className="text-red-500">*</span>
                            </label>
                            <Input
                                placeholder="e.g. CA, Exam, Test 1"
                                value={form.name}
                                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                                autoFocus
                            />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Type</label>
                            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {TYPE_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">
                                    Max score <span className="text-red-500">*</span>
                                </label>
                                <Input
                                    type="number"
                                    min={1}
                                    max={100}
                                    placeholder="40"
                                    value={form.maxScore}
                                    onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Weight</label>
                                <Input
                                    type="number"
                                    min={0.1}
                                    step={0.1}
                                    placeholder="1"
                                    value={form.weight}
                                    onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))}
                                />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Order</label>
                                <Input
                                    type="number"
                                    min={1}
                                    placeholder="1"
                                    value={form.order}
                                    onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))}
                                />
                            </div>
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
                        <Button variant="outline" onClick={() => setCreateOpen(false)} disabled={submitting}>Cancel</Button>
                        <Button onClick={handleCreate}
                            disabled={submitting || !form.name.trim() || !form.maxScore}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
                            {submitting && <RefreshCw size={14} className="animate-spin" />}
                            Create type
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* ── Edit Dialog ── */}
            <Dialog open={editOpen} onOpenChange={setEditOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle>Edit assessment type</DialogTitle>
                        <DialogDescription>Update <strong>{selected?.name}</strong>.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Name</label>
                            <Input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} autoFocus />
                        </div>
                        <div className="space-y-1.5">
                            <label className="text-sm font-medium text-gray-700">Type</label>
                            <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v }))}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    {TYPE_OPTIONS.map((o) => (
                                        <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="grid grid-cols-3 gap-3">
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Max score</label>
                                <Input type="number" min={1} value={form.maxScore}
                                    onChange={(e) => setForm((f) => ({ ...f, maxScore: e.target.value }))} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Weight</label>
                                <Input type="number" min={0.1} step={0.1} value={form.weight}
                                    onChange={(e) => setForm((f) => ({ ...f, weight: e.target.value }))} />
                            </div>
                            <div className="space-y-1.5">
                                <label className="text-sm font-medium text-gray-700">Order</label>
                                <Input type="number" min={1} value={form.order}
                                    onChange={(e) => setForm((f) => ({ ...f, order: e.target.value }))} />
                            </div>
                        </div>
                        <label className="flex items-center gap-2.5 cursor-pointer select-none">
                            <input type="checkbox" checked={form.isActive}
                                onChange={(e) => setForm((f) => ({ ...f, isActive: e.target.checked }))}
                                className="w-4 h-4 rounded border-gray-300 accent-blue-600" />
                            <span className="text-sm text-gray-700">Active</span>
                        </label>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setEditOpen(false)} disabled={submitting}>Cancel</Button>
                        <Button onClick={handleEdit} disabled={submitting}
                            className="bg-blue-600 hover:bg-blue-700 gap-2">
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
                        <DialogTitle>Delete assessment type</DialogTitle>
                        <DialogDescription>This cannot be undone.</DialogDescription>
                    </DialogHeader>
                    <div className="py-2">
                        <div className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-lg p-4">
                            <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                            <p className="text-sm text-red-700">
                                Deleting <strong>"{selected?.name}"</strong> will affect all scores recorded under this type.
                                This action cannot be undone.
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDeleteOpen(false)} disabled={deleting}>Cancel</Button>
                        <Button variant="destructive" onClick={handleDelete} disabled={deleting} className="gap-2">
                            {deleting && <RefreshCw size={14} className="animate-spin" />}
                            Delete
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </div>
    )
}
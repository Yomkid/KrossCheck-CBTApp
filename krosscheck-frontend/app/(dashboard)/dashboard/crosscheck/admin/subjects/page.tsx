'use client'

import { useState } from 'react'
import {
    Plus, Search, Pencil, Trash2, Globe, Lock,
    MoreHorizontal, BookOpen, RefreshCw,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader, AlertDialogTitle,
} from '@/components/system/alert-dialog'
import { useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService, type OlevelSubject } from '@/lib/services/crosscheck.service'

// ── Grade map ────────────────────────────────────────────────
const GRADE_MAP: Record<number, string> = { 1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6' }

// ── Subject Form Dialog ───────────────────────────────────────
function SubjectDialog({
    open, onClose, subject, onSaved,
}: {
    open: boolean
    onClose: () => void
    subject: OlevelSubject | null
    onSaved: () => void
}) {
    const [name, setName] = useState(subject?.name ?? '')
    const [code, setCode] = useState(subject?.code ?? '')
    const [isGlobal, setIsGlobal] = useState(subject?.isGlobalCompulsory ?? false)
    const [status, setStatus] = useState(subject?.status ?? true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const isEdit = !!subject

    async function handleSave() {
        if (!name.trim() || !code.trim()) { setError('Name and code are required.'); return }
        setSaving(true)
        setError(null)
        try {
            if (isEdit) {
                await crosscheckService.subjects.update(subject.id, { name, code, isGlobalCompulsory: isGlobal, status })
            } else {
                await crosscheckService.subjects.create({ name, code, isGlobalCompulsory: isGlobal, status })
            }
            onSaved()
            onClose()
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Failed to save subject.')
        } finally {
            setSaving(false)
        }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{isEdit ? 'Edit Subject' : 'Add Subject'}</DialogTitle>
                    <DialogDescription>
                        {isEdit ? `Editing "${subject.name}"` : 'Add a new O\'Level subject to the system.'}
                    </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                    {error && (
                        <p className="text-sm text-red-600 bg-red-50 dark:bg-red-950/20 border border-red-200 rounded-md px-3 py-2">
                            {error}
                        </p>
                    )}
                    <div className="space-y-1.5">
                        <Label htmlFor="name">Subject Name</Label>
                        <Input id="name" value={name} onChange={e => setName(e.target.value)}
                            placeholder="e.g. English Language" />
                    </div>
                    <div className="space-y-1.5">
                        <Label htmlFor="code">Subject Code</Label>
                        <Input id="code" value={code} onChange={e => setCode(e.target.value.toUpperCase())}
                            placeholder="e.g. ENG" maxLength={10} />
                        <p className="text-xs text-muted-foreground">Uppercase letters, numbers, and hyphens only.</p>
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <div className="space-y-0.5">
                            <Label className="flex items-center gap-2">
                                <Globe className="h-4 w-4 text-blue-500" />
                                Globally Compulsory
                            </Label>
                            <p className="text-xs text-muted-foreground">
                                Mark as globally required (English Language only).
                            </p>
                        </div>
                        <Switch
                            checked={isGlobal}
                            onCheckedChange={setIsGlobal}
                            disabled={subject?.isGlobalCompulsory && isEdit}
                        />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <Label>Active</Label>
                        <Switch
                            checked={status}
                            onCheckedChange={setStatus}
                            disabled={subject?.isGlobalCompulsory && isEdit}
                        />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Add Subject'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

// ── Main Page ─────────────────────────────────────────────────
export default function SubjectsPage() {
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all')
    const [page, setPage] = useState(1)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editSubject, setEditSubject] = useState<OlevelSubject | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<OlevelSubject | null>(null)
    const [deleting, setDeleting] = useState(false)

    const { data, loading, refetch } = useSubjects({ search, status: statusFilter, page, limit: 20 })

    function openAdd() { setEditSubject(null); setDialogOpen(true) }
    function openEdit(s: OlevelSubject) { setEditSubject(s); setDialogOpen(true) }

    async function handleDelete() {
        if (!deleteTarget) return
        setDeleting(true)
        try {
            await crosscheckService.subjects.remove(deleteTarget.id)
            setDeleteTarget(null)
            refetch()
        } catch (e: any) {
            alert(e?.response?.data?.message || 'Failed to delete subject.')
        } finally {
            setDeleting(false)
        }
    }

    return (
        <div className="p-6 space-y-6 max-w-5xl">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">O'Level Subjects</h1>
                    <p className="text-muted-foreground text-sm mt-0.5">
                        Manage subjects used in eligibility checks
                    </p>
                </div>
                <Button onClick={openAdd}>
                    <Plus className="h-4 w-4 mr-2" />Add Subject
                </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search subjects..."
                        className="pl-9"
                        value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1) }}
                    />
                </div>
                <Select value={statusFilter} onValueChange={v => { setStatusFilter(v as 'all' | 'active' | 'inactive'); setPage(1) }}>
                    <SelectTrigger className="w-full sm:w-36">
                        <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Status</SelectItem>
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                </Select>
                <Button variant="outline" size="icon" onClick={() => refetch()}>
                    <RefreshCw className="h-4 w-4" />
                </Button>
            </div>

            {/* Table */}
            <Card>
                <CardHeader className="pb-0">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                        {loading ? '—' : `${data?.pagination.total ?? 0} subjects`}
                    </CardTitle>
                </CardHeader>
                <CardContent className="p-0 mt-2">
                    {loading ? (
                        <div className="divide-y">
                            {[...Array(8)].map((_, i) => (
                                <div key={i} className="flex items-center gap-4 px-6 py-4">
                                    <Skeleton className="h-8 w-8 rounded-full" />
                                    <div className="flex-1 space-y-1.5">
                                        <Skeleton className="h-4 w-40" />
                                        <Skeleton className="h-3 w-24" />
                                    </div>
                                    <Skeleton className="h-5 w-16 rounded-full" />
                                    <Skeleton className="h-5 w-16 rounded-full" />
                                    <Skeleton className="h-8 w-8 rounded" />
                                </div>
                            ))}
                        </div>
                    ) : !data?.items?.length ? (
                        <div className="flex flex-col items-center py-16">
                            <BookOpen className="h-10 w-10 text-muted-foreground/40 mb-3" />
                            <p className="text-muted-foreground text-sm">No subjects found.</p>
                            <Button variant="link" size="sm" onClick={openAdd} className="mt-2">Add the first subject</Button>
                        </div>
                    ) : (
                        <div className="divide-y">
                            {data.items.map((subject) => (
                                <div key={subject.id} className="flex items-center gap-4 px-6 py-3.5 hover:bg-muted/30 transition-colors">
                                    {/* Icon */}
                                    <div className={`p-2 rounded-full ${subject.isGlobalCompulsory ? 'bg-blue-100 dark:bg-blue-900/30' : 'bg-muted'}`}>
                                        {subject.isGlobalCompulsory
                                            ? <Globe className="h-4 w-4 text-blue-500" />
                                            : <BookOpen className="h-4 w-4 text-muted-foreground" />}
                                    </div>

                                    {/* Name + code */}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                            <p className="font-medium text-sm">{subject.name}</p>
                                            {subject.isGlobalCompulsory && (
                                                <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">
                                                    <Globe className="h-3 w-3 mr-1" />Global
                                                </Badge>
                                            )}
                                        </div>
                                        <p className="text-xs text-muted-foreground font-mono">{subject.code}</p>
                                    </div>

                                    {/* Usage */}
                                    {subject._count && (
                                        <div className="hidden md:flex items-center gap-1 text-xs text-muted-foreground">
                                            <span>{subject._count.olevelResults} results</span>
                                        </div>
                                    )}

                                    {/* Status */}
                                    <Badge
                                        variant={subject.status ? 'default' : 'secondary'}
                                        className={subject.status
                                            ? 'bg-emerald-100 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                            : ''}
                                    >
                                        {subject.status ? 'Active' : 'Inactive'}
                                    </Badge>

                                    {/* Actions */}
                                    {subject.isGlobalCompulsory ? (
                                        <div className="p-2 text-muted-foreground">
                                            <Lock className="h-4 w-4" />
                                        </div>
                                    ) : (
                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                                    <MoreHorizontal className="h-4 w-4" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end">
                                                <DropdownMenuItem onClick={() => openEdit(subject)}>
                                                    <Pencil className="h-4 w-4 mr-2" />Edit
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                <DropdownMenuItem
                                                    className="text-red-600 focus:text-red-600"
                                                    onClick={() => setDeleteTarget(subject)}
                                                >
                                                    <Trash2 className="h-4 w-4 mr-2" />Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Pagination */}
            {data && data.pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>
                        Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Page {page} of {data.pagination.pages}
                    </span>
                    <Button variant="outline" size="sm" disabled={page === data.pagination.pages} onClick={() => setPage(p => p + 1)}>
                        Next
                    </Button>
                </div>
            )}

            {/* Subject Dialog */}
            {dialogOpen && (
                <SubjectDialog
                    open={dialogOpen}
                    onClose={() => setDialogOpen(false)}
                    subject={editSubject}
                    onSaved={refetch}
                />
            )}

            {/* Delete Confirm */}
            <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Subject?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>? This cannot be undone.
                            Subjects currently in use by courses or student results cannot be deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={handleDelete}
                            disabled={deleting}
                            className="bg-red-600 hover:bg-red-700"
                        >
                            {deleting ? 'Deleting...' : 'Delete'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
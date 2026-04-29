'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
    Plus, Search, ChevronRight, GraduationCap, RefreshCw,
    CheckCircle2, AlertTriangle, XCircle, MoreHorizontal,
    Pencil, Trash2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from '@/components/ui/dialog'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
    DropdownMenu, DropdownMenuContent, DropdownMenuItem,
    DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
    AlertDialog, AlertDialogAction, AlertDialogCancel,
    AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
    AlertDialogHeader, AlertDialogTitle,
} from '@/components/system/alert-dialog'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/system/switch'
import { useCourses } from '@/hooks/use-crosscheck'
import { crosscheckService, type CrosscheckCourse } from '@/lib/services/crosscheck.service'

const CATEGORIES = [
    'Science', 'Engineering', 'Medicine', 'Arts', 'Social Sciences',
    'Law', 'Education', 'Agriculture', 'Business', 'Pharmacy', 'Technology', 'Others',
]

function configBadge(ok: boolean, label: string) {
    if (ok) return (
        <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5" />{label}
        </span>
    )
    return (
        <span className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
            <AlertTriangle className="h-3.5 w-3.5" />{label}
        </span>
    )
}

function CourseDialog({
    open, onClose, course, onSaved,
}: {
    open: boolean; onClose: () => void
    course: CrosscheckCourse | null; onSaved: () => void
}) {
    const [name, setName] = useState(course?.name ?? '')
    const [category, setCategory] = useState(course?.category ?? '')
    const [description, setDescription] = useState(course?.description ?? '')
    const [status, setStatus] = useState(course?.status ?? true)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)

    async function handleSave() {
        if (!name.trim() || !category) { setError('Name and category are required.'); return }
        setSaving(true); setError(null)
        try {
            if (course) {
                await crosscheckService.courses.update(course.id, { name, category, description, status })
            } else {
                await crosscheckService.courses.create({ name, category, description, status })
            }
            onSaved(); onClose()
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Failed to save course.')
        } finally { setSaving(false) }
    }

    return (
        <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{course ? 'Edit Course' : 'Add Course'}</DialogTitle>
                    <DialogDescription>University course for eligibility checking.</DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                    {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
                    <div className="space-y-1.5">
                        <Label>Course Name</Label>
                        <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Medicine & Surgery" />
                    </div>
                    <div className="space-y-1.5">
                        <Label>Category</Label>
                        <Select value={category} onValueChange={setCategory}>
                            <SelectTrigger><SelectValue placeholder="Select category" /></SelectTrigger>
                            <SelectContent>
                                {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Description <span className="text-muted-foreground">(optional)</span></Label>
                        <Textarea value={description} onChange={e => setDescription(e.target.value)}
                            placeholder="Brief description..." rows={2} />
                    </div>
                    <div className="flex items-center justify-between rounded-lg border p-3">
                        <Label>Active</Label>
                        <Switch checked={status} onCheckedChange={setStatus} />
                    </div>
                </div>
                <DialogFooter>
                    <Button variant="outline" onClick={onClose} disabled={saving}>Cancel</Button>
                    <Button onClick={handleSave} disabled={saving}>
                        {saving ? 'Saving...' : course ? 'Save Changes' : 'Add Course'}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    )
}

export default function CoursesPage() {
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('all')
    // FIXED: Explicitly type the status filter to match the hook's expected type
    const [statusFilter, setStatusFilter] = useState<'active' | 'inactive' | 'all'>('all')
    const [page, setPage] = useState(1)
    const [dialogOpen, setDialogOpen] = useState(false)
    const [editCourse, setEditCourse] = useState<CrosscheckCourse | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<CrosscheckCourse | null>(null)
    const [deleting, setDeleting] = useState(false)

    const { data, loading, refetch } = useCourses({
        search,
        category: category === 'all' ? undefined : category,
        status: statusFilter, // Now this matches the expected type
        page,
        limit: 15,
    })

    function openAdd() { setEditCourse(null); setDialogOpen(true) }
    function openEdit(c: CrosscheckCourse) { setEditCourse(c); setDialogOpen(true) }

    async function handleDelete() {
        if (!deleteTarget) return
        setDeleting(true)
        try {
            await crosscheckService.courses.remove(deleteTarget.id)
            setDeleteTarget(null); refetch()
        } catch (e: any) {
            alert(e?.response?.data?.message || 'Failed to delete course.')
        } finally { setDeleting(false) }
    }

    return (
        <div className="p-6 space-y-6 max-w-6xl">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Courses</h1>
                    <p className="text-muted-foreground text-sm mt-0.5">
                        Configure O'Level requirements, JAMB subjects, and cutoff scores per course
                    </p>
                </div>
                <Button onClick={openAdd}>
                    <Plus className="h-4 w-4 mr-2" />Add Course
                </Button>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Search courses..." className="pl-9" value={search}
                        onChange={e => { setSearch(e.target.value); setPage(1) }} />
                </div>
                <Select value={category} onValueChange={v => { setCategory(v); setPage(1) }}>
                    <SelectTrigger className="w-full sm:w-44">
                        <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                </Select>
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v as 'active' | 'inactive' | 'all'); setPage(1) }}>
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

            {/* Count */}
            {!loading && (
                <p className="text-sm text-muted-foreground">
                    {data?.pagination.total ?? 0} courses found
                </p>
            )}

            {/* Course Cards */}
            {loading ? (
                <div className="grid gap-3">
                    {[...Array(6)].map((_, i) => (
                        <Card key={i}><CardContent className="p-5">
                            <div className="flex items-center gap-4">
                                <Skeleton className="h-10 w-10 rounded-xl" />
                                <div className="flex-1 space-y-1.5">
                                    <Skeleton className="h-4 w-48" />
                                    <Skeleton className="h-3 w-32" />
                                </div>
                                <div className="flex gap-6">
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-4 w-20" />
                                    <Skeleton className="h-4 w-20" />
                                </div>
                                <Skeleton className="h-8 w-24 rounded" />
                            </div>
                        </CardContent></Card>
                    ))}
                </div>
            ) : !data?.items?.length ? (
                <div className="flex flex-col items-center py-20">
                    <GraduationCap className="h-12 w-12 text-muted-foreground/40 mb-3" />
                    <p className="text-muted-foreground">No courses found.</p>
                    <Button variant="link" onClick={openAdd} className="mt-2">Add the first course</Button>
                </div>
            ) : (
                <div className="grid gap-3">
                    {data.items.map((course) => {
                        const hasOlevel = (course._count?.olevelRequirements ?? 0) > 0
                        const hasJamb = (course._count?.jambSubjects ?? 0) > 0
                        const hasCutoff = !!course.cutoffs

                        return (
                            <Card key={course.id} className="hover:shadow-sm transition-shadow">
                                <CardContent className="p-5">
                                    <div className="flex items-center gap-4">
                                        {/* Icon */}
                                        <div className="p-2.5 rounded-xl bg-purple-100 dark:bg-purple-900/30 shrink-0">
                                            <GraduationCap className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                                        </div>

                                        {/* Name + category */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-semibold text-sm">{course.name}</p>
                                                <Badge variant="outline" className="text-xs">{course.category}</Badge>
                                                {!course.status && (
                                                    <Badge variant="secondary" className="text-xs">Inactive</Badge>
                                                )}
                                            </div>
                                            {course.description && (
                                                <p className="text-xs text-muted-foreground mt-0.5 truncate">{course.description}</p>
                                            )}
                                        </div>

                                        {/* Config status */}
                                        <div className="hidden lg:flex items-center gap-6 shrink-0">
                                            {configBadge(hasOlevel, "O'Level")}
                                            {configBadge(hasJamb, 'JAMB')}
                                            {configBadge(hasCutoff, 'Cutoff')}
                                        </div>

                                        {/* Actions */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <Button variant="outline" size="sm" asChild>
                                                <Link href={`/dashboard/crosscheck/admin/courses/${course.id}`}>
                                                    Manage <ChevronRight className="h-4 w-4 ml-1" />
                                                </Link>
                                            </Button>
                                            <DropdownMenu>
                                                <DropdownMenuTrigger asChild>
                                                    <Button variant="ghost" size="icon" className="h-8 w-8">
                                                        <MoreHorizontal className="h-4 w-4" />
                                                    </Button>
                                                </DropdownMenuTrigger>
                                                <DropdownMenuContent align="end">
                                                    <DropdownMenuItem onClick={() => openEdit(course)}>
                                                        <Pencil className="h-4 w-4 mr-2" />Edit
                                                    </DropdownMenuItem>
                                                    <DropdownMenuSeparator />
                                                    <DropdownMenuItem className="text-red-600 focus:text-red-600"
                                                        onClick={() => setDeleteTarget(course)}>
                                                        <Trash2 className="h-4 w-4 mr-2" />Delete
                                                    </DropdownMenuItem>
                                                </DropdownMenuContent>
                                            </DropdownMenu>
                                        </div>
                                    </div>

                                    {/* Mobile config status */}
                                    <div className="flex lg:hidden items-center gap-4 mt-3 pt-3 border-t">
                                        {configBadge(hasOlevel, "O'Level")}
                                        {configBadge(hasJamb, 'JAMB')}
                                        {configBadge(hasCutoff, 'Cutoff')}
                                    </div>
                                </CardContent>
                            </Card>
                        )
                    })}
                </div>
            )}

            {/* Pagination */}
            {data && data.pagination.pages > 1 && (
                <div className="flex items-center justify-center gap-2">
                    <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                    <span className="text-sm text-muted-foreground">Page {page} of {data.pagination.pages}</span>
                    <Button variant="outline" size="sm" disabled={page === data.pagination.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
                </div>
            )}

            {dialogOpen && (
                <CourseDialog open={dialogOpen} onClose={() => setDialogOpen(false)} course={editCourse} onSaved={refetch} />
            )}
            <AlertDialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Course?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Delete <strong>{deleteTarget?.name}</strong>? This will also remove all associated requirements.
                            Courses with existing crosscheck requests cannot be deleted.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
                        <AlertDialogAction onClick={handleDelete} disabled={deleting} className="bg-red-600 hover:bg-red-700">
                            {deleting ? 'Deleting...' : 'Delete'}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
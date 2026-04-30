'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import {
    useSchool,
    useSchoolCourseCutoffs,
    useSchoolSubjectOverrides,
    useAdmissionYears,
    useCourses,
    useSubjects,
    useUpsertSchoolCourseCutoff,
    useUpsertSubjectOverride,
    useDeleteSubjectOverride,
} from '@/hooks/use-crosscheck'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/system/tabs'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/system/select'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/system/dialog'
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from '@/components/system/alert-dialog'
import { Textarea } from '@/components/system/textarea'
import { ArrowLeft, Plus, Pencil, Trash2, ShieldAlert } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

export default function SchoolDetailPage() {
    const params = useParams()
    const schoolId = params.id as string

    const { data: school, loading: schoolLoading } = useSchool(schoolId)
    const { data: years, loading: yearsLoading } = useAdmissionYears()
    const { data: courses, loading: coursesLoading } = useCourses({ status: 'active', limit: 100 })
    const { data: subjects } = useSubjects({ status: 'active', limit: 100 })

    // Initialize with undefined, and only set after data loads
    const [selectedYearId, setSelectedYearId] = useState<string | undefined>(undefined)
    const [selectedCourseId, setSelectedCourseId] = useState<string | undefined>(undefined)

    // Cutoffs - uses selectedYearId
    const { data: cutoffs, loading: cutoffsLoading, refetch: refetchCutoffs } = useSchoolCourseCutoffs(schoolId, selectedYearId)
    const upsertCutoff = useUpsertSchoolCourseCutoff()

    // Overrides - uses selectedCourseId
    const { data: overrides, loading: overridesLoading, refetch: refetchOverrides } = useSchoolSubjectOverrides(
        schoolId,
        selectedCourseId || '',
    )
    const upsertOverride = useUpsertSubjectOverride()
    const removeOverride = useDeleteSubjectOverride()

    const [cutoffDialogOpen, setCutoffDialogOpen] = useState(false)
    const [cutoffForm, setCutoffForm] = useState({ courseId: '', admissionYearId: '', cutoffScore: '' })

    const [overrideDialogOpen, setOverrideDialogOpen] = useState(false)
    const [overrideForm, setOverrideForm] = useState({ subjectId: '', ruleType: 'required' as 'required' | 'forbidden', note: '' })
    const [deleteOverrideTarget, setDeleteOverrideTarget] = useState<string | null>(null)

    const activeYear = years?.find(y => y.isActive)

    // Auto-select first year ONLY when years are loaded and no year is selected
    useEffect(() => {
        if (!yearsLoading && years && years.length > 0 && !selectedYearId) {
            const defaultYear = activeYear?.id || years[0]?.id
            if (defaultYear) {
                setSelectedYearId(defaultYear)
            }
        }
    }, [years, yearsLoading, activeYear, selectedYearId])

    async function handleSaveCutoff() {
        const score = parseInt(cutoffForm.cutoffScore)
        if (!cutoffForm.courseId || !cutoffForm.admissionYearId || isNaN(score)) {
            toast.error('All fields are required')
            return
        }
        try {
            await upsertCutoff.mutateAsync({
                schoolId,
                dto: { courseId: cutoffForm.courseId, admissionYearId: cutoffForm.admissionYearId, cutoffScore: score },
            })
            toast.success('Cutoff saved')
            setCutoffDialogOpen(false)
            setCutoffForm({ courseId: '', admissionYearId: '', cutoffScore: '' })
            // Refetch cutoffs to show the new data
            await refetchCutoffs()
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to save')
        }
    }

    async function handleSaveOverride() {
        if (!overrideForm.subjectId || !selectedCourseId) {
            toast.error('Select a course and subject')
            return
        }
        try {
            await upsertOverride.mutateAsync({
                schoolId,
                courseId: selectedCourseId,
                dto: {
                    subjectId: overrideForm.subjectId,
                    ruleType: overrideForm.ruleType,
                    note: overrideForm.note || undefined,
                },
            })
            toast.success('Override saved')
            setOverrideDialogOpen(false)
            setOverrideForm({ subjectId: '', ruleType: 'required', note: '' })
            // Refetch overrides to show the new data
            await refetchOverrides()
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to save')
        }
    }

    async function handleDeleteOverride() {
        if (!deleteOverrideTarget) return
        try {
            await removeOverride.mutateAsync({ schoolId, overrideId: deleteOverrideTarget })
            toast.success('Override removed')
            setDeleteOverrideTarget(null)
            // Refetch overrides to show the updated data
            await refetchOverrides()
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Failed to remove')
        }
    }

    if (schoolLoading) {
        return (
            <div className="p-6 space-y-4">
                <Skeleton className="h-8 w-64" />
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-96 w-full rounded-xl" />
            </div>
        )
    }

    if (!school) {
        return (
            <div className="p-6 text-center">
                <p className="text-muted-foreground">School not found</p>
                <Button variant="outline" className="mt-4" asChild>
                    <Link href="/dashboard/crosscheck/admin/schools">Back to Schools</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="space-y-6 p-6">
            {/* Header */}
            <div className="flex items-start gap-4">
                <Button variant="ghost" size="icon" className="mt-0.5 shrink-0" asChild>
                    <Link href="/dashboard/crosscheck/admin/schools"><ArrowLeft className="h-4 w-4" /></Link>
                </Button>
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                        <h1 className="text-2xl font-semibold tracking-tight">{school.name}</h1>
                        <Badge variant={school.status ? 'default' : 'secondary'}>{school.status ? 'Active' : 'Inactive'}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                        {school.category?.name} · {school.ownership}
                    </p>
                </div>
            </div>

            <Tabs defaultValue="cutoffs">
                <TabsList>
                    <TabsTrigger value="cutoffs">Course Cutoffs</TabsTrigger>
                    <TabsTrigger value="overrides">Subject Overrides</TabsTrigger>
                </TabsList>

                {/* ── Course Cutoffs Tab ────────────────────────────── */}
                <TabsContent value="cutoffs" className="mt-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between flex-wrap gap-3">
                                <div>
                                    <CardTitle className="text-base">School-Specific Cutoffs</CardTitle>
                                    <CardDescription className="mt-1">
                                        Set per-course cutoff scores for specific admission years. These override course benchmarks.
                                    </CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    {/* FIXED: Use selectedYearId here, not selectedCourseId */}
                                    <Select
                                        value={selectedYearId}
                                        onValueChange={setSelectedYearId}
                                        disabled={yearsLoading}
                                    >
                                        <SelectTrigger className="w-40">
                                            <SelectValue placeholder={yearsLoading ? "Loading years..." : "Select year"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {years?.map(y => (
                                                <SelectItem key={y.id} value={y.id}>
                                                    {y.year}/{y.year + 1} {y.isActive && '(Active)'}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        size="sm"
                                        onClick={() => {
                                            setCutoffForm({
                                                courseId: '',
                                                admissionYearId: selectedYearId || activeYear?.id || '',
                                                cutoffScore: ''
                                            })
                                            setCutoffDialogOpen(true)
                                        }}
                                    >
                                        <Plus className="h-3.5 w-3.5 mr-1.5" />
                                        Set Cutoff
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {cutoffsLoading ? (
                                <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
                            ) : !cutoffs?.length ? (
                                <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                                    No cutoffs set for this school yet.
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {cutoffs.map((c) => (
                                        <div key={c.id} className="flex items-center justify-between py-3">
                                            <div>
                                                <p className="text-sm font-medium">{c.course?.name ?? 'Unknown Course'}</p>
                                                <p className="text-xs text-muted-foreground">{c.year?.year}/{(c.year?.year ?? 0) + 1}</p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="text-sm font-bold tabular-nums">{c.cutoffScore} pts</span>
                                                <Button
                                                    size="sm"
                                                    variant="ghost"
                                                    onClick={() => {
                                                        setCutoffForm({
                                                            courseId: c.courseId,
                                                            admissionYearId: c.admissionYearId,
                                                            cutoffScore: c.cutoffScore.toString(),
                                                        })
                                                        setCutoffDialogOpen(true)
                                                    }}
                                                >
                                                    <Pencil className="h-3.5 w-3.5" />
                                                </Button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>

                {/* ── Subject Overrides Tab ─────────────────────────── */}
                <TabsContent value="overrides" className="mt-4">
                    <Card>
                        <CardHeader>
                            <div className="flex items-center justify-between flex-wrap gap-3">
                                <div>
                                    <CardTitle className="text-base">Subject Overrides</CardTitle>
                                    <CardDescription className="mt-1">
                                        School-specific JAMB subject rules — require or forbid certain subjects for specific courses.
                                    </CardDescription>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Select
                                        value={selectedCourseId}
                                        onValueChange={setSelectedCourseId}
                                        disabled={coursesLoading}
                                    >
                                        <SelectTrigger className="w-52">
                                            <SelectValue placeholder={coursesLoading ? "Loading courses..." : "Select course"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {courses?.items.map(c => (
                                                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                    <Button
                                        size="sm"
                                        disabled={!selectedCourseId}
                                        onClick={() => {
                                            setOverrideForm({ subjectId: '', ruleType: 'required', note: '' })
                                            setOverrideDialogOpen(true)
                                        }}
                                    >
                                        <Plus className="h-3.5 w-3.5 mr-1.5" />
                                        Add Override
                                    </Button>
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent>
                            {!selectedCourseId ? (
                                <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                                    Select a course above to view and manage subject overrides.
                                </div>
                            ) : overridesLoading ? (
                                <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
                            ) : !overrides?.length ? (
                                <div className="text-center py-8 text-sm text-muted-foreground border-2 border-dashed rounded-lg">
                                    No overrides for this course at this school.
                                </div>
                            ) : (
                                <div className="divide-y">
                                    {overrides.map((o) => (
                                        <div key={o.id} className="flex items-center justify-between py-3">
                                            <div className="flex items-center gap-3">
                                                <ShieldAlert className={`h-4 w-4 ${o.ruleType === 'required' ? 'text-blue-500' : 'text-red-500'}`} />
                                                <div>
                                                    <p className="text-sm font-medium">{o.subject?.name ?? 'Unknown Subject'}</p>
                                                    <div className="flex items-center gap-2 mt-0.5">
                                                        <Badge
                                                            variant={o.ruleType === 'required' ? 'default' : 'destructive'}
                                                            className="text-xs capitalize"
                                                        >
                                                            {o.ruleType}
                                                        </Badge>
                                                        {o.note && <span className="text-xs text-muted-foreground">{o.note}</span>}
                                                    </div>
                                                </div>
                                            </div>
                                            <Button
                                                size="icon"
                                                variant="ghost"
                                                className="h-8 w-8 text-destructive hover:text-destructive"
                                                onClick={() => setDeleteOverrideTarget(o.id)}
                                            >
                                                <Trash2 className="h-3.5 w-3.5" />
                                            </Button>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>

            {/* Dialogs remain the same */}
            <Dialog open={cutoffDialogOpen} onOpenChange={setCutoffDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Set Course Cutoff</DialogTitle>
                        <DialogDescription>Set a specific JAMB cutoff score for a course at this school.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                        <div className="space-y-2">
                            <Label>Course <span className="text-destructive">*</span></Label>
                            <Select
                                value={cutoffForm.courseId || undefined}
                                onValueChange={(v) => setCutoffForm(f => ({ ...f, courseId: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={coursesLoading ? "Loading..." : "Select course"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {courses?.items.map(c => (
                                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Admission Year <span className="text-destructive">*</span></Label>
                            <Select
                                value={cutoffForm.admissionYearId || undefined}
                                onValueChange={(v) => setCutoffForm(f => ({ ...f, admissionYearId: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={yearsLoading ? "Loading..." : "Select year"} />
                                </SelectTrigger>
                                <SelectContent>
                                    {years?.map(y => (
                                        <SelectItem key={y.id} value={y.id}>{y.year}/{y.year + 1}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Cutoff Score (0–400) <span className="text-destructive">*</span></Label>
                            <Input
                                type="number"
                                min={0}
                                max={400}
                                placeholder="e.g. 250"
                                value={cutoffForm.cutoffScore}
                                onChange={(e) => setCutoffForm(f => ({ ...f, cutoffScore: e.target.value }))}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setCutoffDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveCutoff} disabled={upsertCutoff.isPending}>
                            {upsertCutoff.isPending ? 'Saving...' : 'Save Cutoff'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <Dialog open={overrideDialogOpen} onOpenChange={setOverrideDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Add Subject Override</DialogTitle>
                        <DialogDescription>Require or forbid a JAMB subject for this school and course combination.</DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                        <div className="space-y-2">
                            <Label>Subject <span className="text-destructive">*</span></Label>
                            <Select
                                value={overrideForm.subjectId || undefined}
                                onValueChange={(v) => setOverrideForm(f => ({ ...f, subjectId: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Select subject" />
                                </SelectTrigger>
                                <SelectContent>
                                    {subjects?.items.map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Rule Type <span className="text-destructive">*</span></Label>
                            <Select
                                value={overrideForm.ruleType}
                                onValueChange={(v: any) => setOverrideForm(f => ({ ...f, ruleType: v }))}
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="required">Required — student must have this subject</SelectItem>
                                    <SelectItem value="forbidden">Forbidden — student must NOT have this subject</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Note (optional)</Label>
                            <Textarea
                                placeholder="Reason for this override..."
                                value={overrideForm.note}
                                onChange={(e) => setOverrideForm(f => ({ ...f, note: e.target.value }))}
                                rows={2}
                            />
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setOverrideDialogOpen(false)}>Cancel</Button>
                        <Button onClick={handleSaveOverride} disabled={upsertOverride.isPending}>
                            {upsertOverride.isPending ? 'Saving...' : 'Save Override'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={!!deleteOverrideTarget} onOpenChange={(o) => !o && setDeleteOverrideTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Remove Override</AlertDialogTitle>
                        <AlertDialogDescription>Are you sure you want to remove this subject override?</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDeleteOverride}>
                            Remove
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
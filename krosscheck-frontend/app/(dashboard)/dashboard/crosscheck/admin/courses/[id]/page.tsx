'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import {
    ArrowLeft, Plus, Trash2, Save, Target,
    GraduationCap, TrendingUp, Info, Loader2,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/system/card'
import { Badge } from '@/components/system/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Input } from '@/components/system/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/system/switch'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import {
    Tooltip, TooltipContent, TooltipProvider, TooltipTrigger,
} from '@/components/system/tooltip'
import {
    useCourse, useCourseOlevelRequirements, useCourseJambSubjects,
    useCourseCutoff, useSubjects,
} from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'

const GRADE_MAP: Record<number, string> = { 1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6', 7: 'D7', 8: 'E8', 9: 'F9' }

// ── O'Level Requirements Tab ──────────────────────────────────
// ── O'Level Requirements Tab ──────────────────────────────────
// ── O'Level Requirements Tab ──────────────────────────────────
function OlevelTab({ courseId }: { courseId: string }) {
    const { data: reqs, loading: reqsLoading, refetch } = useCourseOlevelRequirements(courseId)
    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })

    const [rows, setRows] = useState<{ subjectId: string; minGrade: number; isCompulsory: boolean; groupKey: string }[]>([])
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        if (reqs) {
            setRows(reqs.map(r => ({
                subjectId: r.subjectId,
                minGrade: r.minGrade,
                isCompulsory: r.isCompulsory,
                groupKey: r.groupKey ?? '',
            })))
        }
    }, [reqs])

    function addRow() {
        setRows(r => [...r, { subjectId: '', minGrade: 6, isCompulsory: false, groupKey: '' }])
        setError(null)
    }

    function removeRow(i: number) {
        setRows(r => r.filter((_, idx) => idx !== i))
        setError(null)
    }

    function updateRow(i: number, key: string, value: any) {
        console.log(`Updating row ${i}, key: ${key}, value:`, value) // Debug log
        setRows(prevRows => {
            const newRows = [...prevRows]
            newRows[i] = { ...newRows[i], [key]: value }
            console.log('Updated rows:', newRows) // Debug log
            return newRows
        })
        setError(null)
    }

    async function handleSave() {
        console.log('Current rows before save:', rows) // Debug log

        // Filter out rows without subjectId
        const rowsWithMissingSubject = rows.filter(r => !r.subjectId || r.subjectId === '')

        if (rowsWithMissingSubject.length > 0) {
            setError(`Please select a subject for all rows. ${rowsWithMissingSubject.length} row(s) missing subject selection.`)
            return
        }

        if (rows.length === 0) {
            setError('Please add at least one subject requirement.')
            return
        }

        setSaving(true)
        setError(null)
        setSuccess(false)

        try {
            const payload = rows.map(r => ({
                subjectId: r.subjectId,
                minGrade: r.minGrade,
                isCompulsory: r.isCompulsory,
                groupKey: r.groupKey || undefined,
            }))

            console.log('Saving O-Level requirements payload:', JSON.stringify(payload, null, 2))

            const result = await crosscheckService.courses.updateOlevelRequirements(courseId, payload)
            console.log('Save result:', result)

            setSuccess(true)
            await refetch()
            setTimeout(() => setSuccess(false), 3000)
        } catch (e: any) {
            console.error('Save error details:', e)
            console.error('Error response:', e?.response)
            console.error('Error message:', e?.message)

            const errorMessage = e?.response?.data?.message || e?.message || 'Failed to save requirements.'
            setError(errorMessage)
        } finally {
            setSaving(false)
        }
    }

    const subjects = subjectsData?.items ?? []
    console.log('Available subjects:', subjects.length) // Debug log

    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-sm text-muted-foreground">
                        Set the minimum O'Level grades required. English is mandatory. Minimum 5 subjects.
                    </p>
                </div>
                <Button onClick={addRow} size="sm" variant="outline">
                    <Plus className="h-4 w-4 mr-2" />Add Subject
                </Button>
            </div>

            {error && (
                <div className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                    {error}
                </div>
            )}
            {success && (
                <div className="text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
                    Requirements saved successfully.
                </div>
            )}

            {reqsLoading ? (
                <div className="space-y-2">
                    {[...Array(5)].map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                    ))}
                </div>
            ) : (
                <div className="space-y-2">
                    {rows.length === 0 && (
                        <div className="text-center py-8 border-2 border-dashed rounded-lg">
                            <p className="text-muted-foreground text-sm">No requirements set. Add subjects above.</p>
                        </div>
                    )}
                    {rows.map((row, i) => (
                        <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg border bg-muted/20">
                            {/* Subject select */}
                            <div className="col-span-4">
                                <Select
                                    value={row.subjectId || undefined}
                                    onValueChange={v => {
                                        console.log(`Selected subject for row ${i}:`, v)
                                        updateRow(i, 'subjectId', v)
                                    }}
                                >
                                    <SelectTrigger className={`h-9 text-sm ${!row.subjectId ? 'border-red-300' : ''}`}>
                                        <SelectValue placeholder="Select subject" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {subjects.map(s => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.name}
                                                {s.isGlobalCompulsory && ' 🌐'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                {!row.subjectId && (
                                    <p className="text-xs text-red-500 mt-1">Subject required</p>
                                )}
                            </div>

                            {/* Min grade */}
                            <div className="col-span-2">
                                <Select
                                    value={String(row.minGrade)}
                                    onValueChange={v => updateRow(i, 'minGrade', Number(v))}
                                >
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {Object.entries(GRADE_MAP).map(([num, label]) => (
                                            <SelectItem key={num} value={num}>{label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>

                            {/* Compulsory toggle */}
                            <div className="col-span-2 flex items-center gap-2 justify-center">
                                <Switch
                                    checked={row.isCompulsory}
                                    onCheckedChange={v => updateRow(i, 'isCompulsory', v)}
                                    className="scale-90"
                                />
                                <span className="text-xs text-muted-foreground hidden sm:inline">Required</span>
                            </div>

                            {/* Group key */}
                            <div className="col-span-3">
                                <Input
                                    className="h-9 text-sm"
                                    placeholder="Group key (optional)"
                                    value={row.groupKey}
                                    onChange={e => updateRow(i, 'groupKey', e.target.value)}
                                />
                            </div>

                            {/* Remove */}
                            <div className="col-span-1 flex justify-end">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-500 hover:text-red-600"
                                    onClick={() => removeRow(i)}
                                >
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {rows.length > 0 && (
                <div className="flex justify-between items-center pt-2">
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Info className="h-3.5 w-3.5" />
                        Group key: use same key for subjects where "any N from group" applies.
                    </p>
                    <Button
                        onClick={handleSave}
                        disabled={saving}
                    >
                        {saving ? (
                            <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</>
                        ) : (
                            <><Save className="h-4 w-4 mr-2" />Save Requirements</>
                        )}
                    </Button>
                </div>
            )}
        </div>
    )
}

// ── JAMB Subjects Tab ─────────────────────────────────────────
function JambTab({ courseId }: { courseId: string }) {
    const { data: jambSubjs, loading, refetch } = useCourseJambSubjects(courseId)
    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })

    const [rows, setRows] = useState<{ subjectId: string; isCompulsory: boolean; groupKey: string }[]>([])
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        if (jambSubjs) {
            setRows(jambSubjs.map(r => ({
                subjectId: r.subjectId,
                isCompulsory: r.isCompulsory,
                groupKey: r.groupKey ?? '',
            })))
        }
    }, [jambSubjs])

    function addRow() {
        if (rows.length >= 4) { return }
        setRows(r => [...r, { subjectId: '', isCompulsory: false, groupKey: '' }])
    }

    function removeRow(i: number) {
        setRows(r => r.filter((_, idx) => idx !== i))
    }

    function updateRow(i: number, key: string, value: any) {
        setRows(r => r.map((row, idx) => idx === i ? { ...row, [key]: value } : row))
    }

    async function handleSave() {
        if (rows.length !== 4) { setError('Exactly 4 JAMB subjects required.'); return }
        const invalid = rows.find(r => !r.subjectId)
        if (invalid) { setError('All 4 subjects must be selected.'); return }
        setSaving(true); setError(null); setSuccess(false)
        try {
            await crosscheckService.courses.updateJambSubjects(courseId, rows.map((r, idx) => ({
                subjectId: r.subjectId,
                isCompulsory: r.isCompulsory,
                groupKey: r.groupKey || undefined,
                order: idx,
            })))
            setSuccess(true); refetch()
            setTimeout(() => setSuccess(false), 3000)
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Failed to save JAMB subjects.')
        } finally { setSaving(false) }
    }

    const subjects = subjectsData?.items ?? []

    return (
        <div className="space-y-4">
            <div className="flex items-start justify-between">
                <p className="text-sm text-muted-foreground">
                    Select exactly 4 JAMB subjects. English Language must be included and set as compulsory.
                </p>
                <Button onClick={addRow} size="sm" variant="outline" disabled={rows.length >= 4}>
                    <Plus className="h-4 w-4 mr-2" />Add
                </Button>
            </div>

            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
            {success && <p className="text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">JAMB subjects saved.</p>}

            <div className="space-y-2">
                {rows.length === 0 && !loading && (
                    <div className="text-center py-8 border-2 border-dashed rounded-lg">
                        <p className="text-muted-foreground text-sm">No JAMB subjects set. Add up to 4 subjects.</p>
                    </div>
                )}
                {loading
                    ? [...Array(4)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)
                    : rows.map((row, i) => (
                        <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg border bg-muted/20">
                            <div className="col-span-1 flex items-center justify-center">
                                <span className="text-sm font-mono font-bold text-muted-foreground">{i + 1}</span>
                            </div>
                            <div className="col-span-5">
                                <Select value={row.subjectId} onValueChange={v => updateRow(i, 'subjectId', v)}>
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue placeholder="Select subject" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {subjects.map(s => (
                                            <SelectItem key={s.id} value={s.id}>
                                                {s.name}{s.isGlobalCompulsory && ' 🌐'}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="col-span-3 flex items-center gap-2 justify-center">
                                <Switch checked={row.isCompulsory} onCheckedChange={v => updateRow(i, 'isCompulsory', v)} className="scale-90" />
                                <span className="text-xs text-muted-foreground hidden sm:inline">Compulsory</span>
                            </div>
                            <div className="col-span-2">
                                <Input className="h-9 text-sm" placeholder="Group key" value={row.groupKey}
                                    onChange={e => updateRow(i, 'groupKey', e.target.value)} />
                            </div>
                            <div className="col-span-1 flex justify-end">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-600"
                                    onClick={() => removeRow(i)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
            </div>

            <div className="flex items-center justify-between pt-2">
                <Badge variant="outline" className={rows.length === 4 ? 'border-emerald-200 text-emerald-600' : 'border-amber-200 text-amber-600'}>
                    {rows.length}/4 subjects
                </Badge>
                <Button onClick={handleSave} disabled={saving || rows.length !== 4}>
                    {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</> : <><Save className="h-4 w-4 mr-2" />Save JAMB Subjects</>}
                </Button>
            </div>
        </div>
    )
}

// ── Cutoff Tab ────────────────────────────────────────────────
function CutoffTab({ courseId }: { courseId: string }) {
    const { data: cutoff, loading, refetch } = useCourseCutoff(courseId)
    const [score, setScore] = useState<number | ''>('')
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)
    const [success, setSuccess] = useState(false)

    useEffect(() => {
        if (cutoff?.recommendedScore !== undefined) setScore(cutoff.recommendedScore)
    }, [cutoff])

    async function handleSave() {
        if (score === '' || Number(score) < 0 || Number(score) > 400) {
            setError('Score must be between 0 and 400.'); return
        }
        setSaving(true); setError(null); setSuccess(false)
        try {
            await crosscheckService.courses.updateCutoff(courseId, Number(score))
            setSuccess(true); refetch()
            setTimeout(() => setSuccess(false), 3000)
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Failed to save cutoff.')
        } finally { setSaving(false) }
    }

    return (
        <div className="space-y-4 max-w-sm">
            <p className="text-sm text-muted-foreground">
                The recommended JAMB score for this course. Used as benchmark when no school-specific cutoff is set.
            </p>
            {error && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">{error}</p>}
            {success && <p className="text-sm text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">Cutoff score saved.</p>}

            {loading ? <Skeleton className="h-10 w-full" /> : (
                <div className="space-y-1.5">
                    <Label>Recommended JAMB Score</Label>
                    <div className="flex gap-2">
                        <Input
                            type="number" min={0} max={400}
                            value={score}
                            onChange={e => setScore(e.target.value === '' ? '' : Number(e.target.value))}
                            placeholder="e.g. 260"
                            className="max-w-32"
                        />
                        <span className="flex items-center text-sm text-muted-foreground">/ 400</span>
                    </div>
                    <p className="text-xs text-muted-foreground">JAMB scores range from 0 to 400.</p>
                </div>
            )}

            <Button onClick={handleSave} disabled={saving || score === ''}>
                {saving ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Saving...</> : <><Save className="h-4 w-4 mr-2" />Save Cutoff</>}
            </Button>

            {cutoff && (
                <p className="text-xs text-muted-foreground">
                    Last updated: {new Date(cutoff.updatedAt).toLocaleDateString()}
                </p>
            )}
        </div>
    )
}

// ── Main Page ─────────────────────────────────────────────────
export default function CourseDetailPage() {
    const params = useParams()
    const courseId = params.id as string
    const { data: course, loading } = useCourse(courseId)

    if (loading) {
        return (
            <div className="p-6 space-y-6 max-w-4xl">
                <Skeleton className="h-6 w-24" />
                <div className="space-y-2">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="h-4 w-32" />
                </div>
                <Skeleton className="h-96 w-full" />
            </div>
        )
    }

    if (!course) {
        return (
            <div className="p-6">
                <p className="text-muted-foreground">Course not found.</p>
                <Button variant="link" asChild className="mt-2 px-0">
                    <Link href="/dashboard/crosscheck/admin/courses">← Back to courses</Link>
                </Button>
            </div>
        )
    }

    return (
        <div className="p-6 space-y-6 max-w-4xl">
            {/* Breadcrumb */}
            <Button variant="ghost" size="sm" asChild className="-ml-2">
                <Link href="/dashboard/crosscheck/admin/courses">
                    <ArrowLeft className="h-4 w-4 mr-2" />Back to Courses
                </Link>
            </Button>

            {/* Header */}
            <div className="flex items-start justify-between gap-4">
                <div>
                    <div className="flex items-center gap-3 flex-wrap">
                        <h1 className="text-2xl font-bold tracking-tight">{course.name}</h1>
                        <Badge variant="outline">{course.category}</Badge>
                        {!course.status && <Badge variant="secondary">Inactive</Badge>}
                    </div>
                    {course.description && (
                        <p className="text-muted-foreground text-sm mt-1">{course.description}</p>
                    )}
                </div>
            </div>

            {/* Tabs */}
            <Card>
                <CardContent className="p-6">
                    <Tabs defaultValue="olevel">
                        <TabsList className="mb-6">
                            <TabsTrigger value="olevel" className="flex items-center gap-2">
                                <GraduationCap className="h-4 w-4" />O'Level Requirements
                            </TabsTrigger>
                            <TabsTrigger value="jamb" className="flex items-center gap-2">
                                <Target className="h-4 w-4" />JAMB Subjects
                            </TabsTrigger>
                            <TabsTrigger value="cutoff" className="flex items-center gap-2">
                                <TrendingUp className="h-4 w-4" />Cutoff Score
                            </TabsTrigger>
                        </TabsList>
                        <TabsContent value="olevel"><OlevelTab courseId={courseId} /></TabsContent>
                        <TabsContent value="jamb"><JambTab courseId={courseId} /></TabsContent>
                        <TabsContent value="cutoff"><CutoffTab courseId={courseId} /></TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    )
}
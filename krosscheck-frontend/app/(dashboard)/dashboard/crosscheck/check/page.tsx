// app/dashboard/crosscheck/check/page.tsx

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
    ArrowLeft, ArrowRight, CheckCircle2, GraduationCap,
    Target, TrendingUp, User, Plus, Trash2, Loader2,
    School,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { useSubjects, useCourses, useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'

// ── Constants ─────────────────────────────────────────────────
const GRADE_OPTIONS = [
    { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
    { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
    { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

const SITTING_OPTIONS = [
    { value: 1, label: '1st Sitting' }, { value: 2, label: '2nd Sitting' },
]

const STEPS = [
    { id: 1, label: 'Your Details', icon: User },
    { id: 2, label: 'Course', icon: GraduationCap },
    { id: 3, label: 'School', icon: School },
    { id: 4, label: 'Review', icon: CheckCircle2 },
]

// ── Types ─────────────────────────────────────────────────────
interface OlevelEntry { subjectId: string; grade: number; sitting: number }
interface JambEntry { subjectId: string; score: string }

interface FormState {
    fullName: string
    jambScore: string
    jambYear: string
    sittings: string
    olevelResults: OlevelEntry[]
    jambSubjects: JambEntry[]
    courseId: string
    schoolId: string
    admissionYearId: string
}

// ── Step Indicator ────────────────────────────────────────────
function StepIndicator({ current }: { current: number }) {
    return (
        <div className="flex items-center justify-center gap-0 mb-8">
            {STEPS.map((step, i) => {
                const Icon = step.icon
                const done = step.id < current
                const active = step.id === current
                return (
                    <div key={step.id} className="flex items-center">
                        <div className="flex flex-col items-center gap-1">
                            <div className={`flex items-center justify-center w-9 h-9 rounded-full border-2 transition-all ${done
                                ? 'bg-primary border-primary text-primary-foreground'
                                : active
                                    ? 'border-primary text-primary bg-background'
                                    : 'border-muted-foreground/30 text-muted-foreground/50 bg-background'
                                }`}>
                                {done
                                    ? <CheckCircle2 className="h-4 w-4" />
                                    : <Icon className="h-4 w-4" />}
                            </div>
                            <span className={`text-xs font-medium hidden sm:block ${active ? 'text-primary' : done ? 'text-muted-foreground' : 'text-muted-foreground/50'
                                }`}>
                                {step.label}
                            </span>
                        </div>
                        {i < STEPS.length - 1 && (
                            <div className={`h-px w-12 sm:w-20 mx-1 mb-4 transition-colors ${step.id < current ? 'bg-primary' : 'bg-muted-foreground/20'
                                }`} />
                        )}
                    </div>
                )
            })}
        </div>
    )
}

// ── Step 1: Personal & Academic Details ──────────────────────
// ── Step 1: Personal & Academic Details ──────────────────────
function Step1({
    form, onChange,
}: {
    form: FormState
    onChange: (key: keyof FormState, value: any) => void
}) {
    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const subjects = subjectsData?.items ?? []

    function addOlevel() {
        onChange('olevelResults', [...form.olevelResults, { subjectId: '', grade: 6, sitting: 1 }])
    }

    function removeOlevel(i: number) {
        onChange('olevelResults', form.olevelResults.filter((_, idx) => idx !== i))
    }

    function updateOlevel(i: number, key: keyof OlevelEntry, value: any) {
        const newResults = [...form.olevelResults]
        newResults[i] = { ...newResults[i], [key]: value }
        onChange('olevelResults', newResults)
    }

    function addJamb() {
        if (form.jambSubjects.length >= 4) return
        onChange('jambSubjects', [...form.jambSubjects, { subjectId: '', score: '' }])
    }

    function removeJamb(i: number) {
        onChange('jambSubjects', form.jambSubjects.filter((_, idx) => idx !== i))
    }

    function updateJamb(i: number, key: keyof JambEntry, value: any) {
        const newSubjects = [...form.jambSubjects]
        newSubjects[i] = { ...newSubjects[i], [key]: value }
        console.log(`Updated JAMB subject ${i}:`, newSubjects[i]) // Debug log
        onChange('jambSubjects', newSubjects)
    }

    // Debug: Log current JAMB subjects on render
    console.log('Current JAMB subjects:', form.jambSubjects)

    return (
        <div className="space-y-8">
            {/* JAMB Info */}
            <div>
                <h2 className="text-lg font-semibold mb-4">JAMB Details</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                        <Label>Full Name</Label>
                        <Input
                            placeholder="e.g. Adebayo John"
                            value={form.fullName}
                            onChange={e => onChange('fullName', e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>JAMB Score</Label>
                        <Input
                            type="number" min={0} max={400}
                            placeholder="e.g. 280"
                            value={form.jambScore}
                            onChange={e => onChange('jambScore', e.target.value)}
                        />
                    </div>
                    <div className="space-y-1.5">
                        <Label>JAMB Year</Label>
                        <Select value={form.jambYear} onValueChange={v => onChange('jambYear', v)}>
                            <SelectTrigger><SelectValue placeholder="Select year" /></SelectTrigger>
                            <SelectContent>
                                {[2025, 2024, 2023, 2022, 2021, 2020].map(y => (
                                    <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-1.5">
                        <Label>Number of Sittings</Label>
                        <Select value={form.sittings} onValueChange={v => onChange('sittings', v)}>
                            <SelectTrigger><SelectValue placeholder="Select sittings" /></SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1">1 Sitting</SelectItem>
                                <SelectItem value="2">2 Sittings</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </div>
            </div>

            {/* JAMB Subjects */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <h2 className="text-lg font-semibold">JAMB Subject Combination</h2>
                        <p className="text-xs text-muted-foreground mt-0.5">Select exactly 4 subjects. English is compulsory.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={addJamb} disabled={form.jambSubjects.length >= 4}>
                        <Plus className="h-4 w-4 mr-1" />Add
                    </Button>
                </div>
                <div className="space-y-2">
                    {form.jambSubjects.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4 border-2 border-dashed rounded-lg">
                            Add your 4 JAMB subjects
                        </p>
                    )}
                    {form.jambSubjects.map((j, i) => (
                        <div key={i} className="flex gap-2 items-center p-3 rounded-lg border bg-muted/20">
                            <span className="text-xs font-bold text-muted-foreground w-4 shrink-0">{i + 1}</span>
                            <Select
                                value={j.subjectId || undefined}
                                onValueChange={v => {
                                    console.log(`Selected JAMB subject for row ${i}:`, v)
                                    updateJamb(i, 'subjectId', v)
                                }}
                            >
                                <SelectTrigger className={`flex-1 h-9 ${!j.subjectId ? 'border-red-300' : ''}`}>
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
                            <Input
                                type="number" min={0} max={100}
                                placeholder="Score"
                                className="w-20 h-9 text-sm"
                                value={j.score}
                                onChange={e => updateJamb(i, 'score', e.target.value)}
                            />
                            <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 shrink-0"
                                onClick={() => removeJamb(i)}>
                                <Trash2 className="h-4 w-4" />
                            </Button>
                        </div>
                    ))}
                    {form.jambSubjects.length > 0 && (
                        <Badge variant="outline"
                            className={form.jambSubjects.length === 4 && form.jambSubjects.every(j => j.subjectId)
                                ? 'border-emerald-200 text-emerald-600'
                                : 'border-amber-200 text-amber-600'}>
                            {form.jambSubjects.filter(j => j.subjectId).length}/{form.jambSubjects.length} subjects selected
                        </Badge>
                    )}
                </div>
            </div>

            {/* O'Level Results */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <div>
                        <h2 className="text-lg font-semibold">O'Level Results</h2>
                        <p className="text-xs text-muted-foreground mt-0.5">Add all relevant subjects. Minimum 5 required.</p>
                    </div>
                    <Button size="sm" variant="outline" onClick={addOlevel}>
                        <Plus className="h-4 w-4 mr-1" />Add Subject
                    </Button>
                </div>
                <div className="space-y-2">
                    {form.olevelResults.length === 0 && (
                        <p className="text-sm text-muted-foreground text-center py-4 border-2 border-dashed rounded-lg">
                            Add your O'Level results
                        </p>
                    )}
                    {form.olevelResults.map((r, i) => (
                        <div key={i} className="grid grid-cols-12 gap-2 items-center p-3 rounded-lg border bg-muted/20">
                            <div className="col-span-5">
                                <Select
                                    value={r.subjectId || undefined}
                                    onValueChange={v => updateOlevel(i, 'subjectId', v)}
                                >
                                    <SelectTrigger className={`h-9 text-sm ${!r.subjectId ? 'border-red-300' : ''}`}>
                                        <SelectValue placeholder="Subject" />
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
                            <div className="col-span-3">
                                <Select value={String(r.grade)} onValueChange={v => updateOlevel(i, 'grade', Number(v))}>
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {GRADE_OPTIONS.map(g => (
                                            <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="col-span-3">
                                <Select value={String(r.sitting)} onValueChange={v => updateOlevel(i, 'sitting', Number(v))}>
                                    <SelectTrigger className="h-9 text-sm">
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {SITTING_OPTIONS.map(s => (
                                            <SelectItem key={s.value} value={String(s.value)}>{s.label}</SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="col-span-1 flex justify-end">
                                <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500"
                                    onClick={() => removeOlevel(i)}>
                                    <Trash2 className="h-4 w-4" />
                                </Button>
                            </div>
                        </div>
                    ))}
                    {form.olevelResults.length > 0 && (
                        <Badge variant="outline"
                            className={form.olevelResults.length >= 5 && form.olevelResults.every(r => r.subjectId)
                                ? 'border-emerald-200 text-emerald-600'
                                : 'border-amber-200 text-amber-600'}>
                            {form.olevelResults.filter(r => r.subjectId).length}/{form.olevelResults.length} subjects selected
                        </Badge>
                    )}
                </div>
            </div>
        </div>
    )
}

// ── Step 2: Course Selection ──────────────────────────────────
function Step2({
    form, onChange,
}: {
    form: FormState
    onChange: (key: keyof FormState, value: any) => void
}) {
    const [search, setSearch] = useState('')
    const [category, setCategory] = useState('all')
    const { data } = useCourses({
        search, category: category === 'all' ? undefined : category, status: 'active', limit: 20,
    })

    const CATEGORIES = [
        'Science', 'Engineering', 'Medicine', 'Arts', 'Social Sciences',
        'Law', 'Education', 'Agriculture', 'Business', 'Pharmacy', 'Technology',
    ]

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold mb-1">Choose Your Course</h2>
                <p className="text-sm text-muted-foreground">Select the university course you're applying for.</p>
            </div>

            <div className="flex gap-3 flex-col sm:flex-row">
                <Input
                    placeholder="Search courses..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="flex-1"
                />
                <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger className="w-full sm:w-44">
                        <SelectValue placeholder="All Categories" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>

            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {!data?.items?.length ? (
                    <p className="text-sm text-muted-foreground text-center py-8">No courses found.</p>
                ) : (
                    data.items.map(course => (
                        <button
                            key={course.id}
                            onClick={() => onChange('courseId', course.id)}
                            className={`w-full text-left flex items-center gap-4 p-4 rounded-xl border transition-all ${form.courseId === course.id
                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                : 'border-border bg-card hover:border-muted-foreground/40 hover:bg-muted/20'
                                }`}
                        >
                            <div className={`p-2 rounded-lg shrink-0 ${form.courseId === course.id ? 'bg-primary/10' : 'bg-muted'
                                }`}>
                                <GraduationCap className={`h-4 w-4 ${form.courseId === course.id ? 'text-primary' : 'text-muted-foreground'}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm">{course.name}</p>
                                <p className="text-xs text-muted-foreground">{course.category}</p>
                            </div>
                            {form.courseId === course.id && (
                                <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
                            )}
                        </button>
                    ))
                )}
            </div>
        </div>
    )
}

// ── Step 3: School (Optional) ────────────────────────────────
function Step3({
    form, onChange,
}: {
    form: FormState
    onChange: (key: keyof FormState, value: any) => void
}) {
    const [search, setSearch] = useState('')
    const { data: schoolsData } = useSchools({ search, limit: 15 })
    const { data: years } = useAdmissionYears()

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold mb-1">School & Admission Year</h2>
                <p className="text-sm text-muted-foreground">
                    Optionally select a school to check against their specific cutoff.
                    Skip to check against general cutoffs only.
                </p>
            </div>

            {/* Admission Year (required) */}
            <div className="space-y-1.5">
                <Label>Admission Year <span className="text-red-500">*</span></Label>
                <Select value={form.admissionYearId} onValueChange={v => onChange('admissionYearId', v)}>
                    <SelectTrigger>
                        <SelectValue placeholder="Select admission year" />
                    </SelectTrigger>
                    <SelectContent>
                        {(years ?? []).map(y => (
                            <SelectItem key={y.id} value={y.id}>
                                {y.year}{y.isActive && ' (Current)'}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </div>

            {/* School (optional) */}
            <div>
                <div className="flex items-center justify-between mb-3">
                    <Label>School <span className="text-muted-foreground text-xs">(optional)</span></Label>
                    {form.schoolId && (
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-muted-foreground"
                            onClick={() => onChange('schoolId', '')}>
                            Clear selection
                        </Button>
                    )}
                </div>
                <Input
                    placeholder="Search schools..."
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    className="mb-3"
                />
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                    {/* No school option */}
                    <button
                        onClick={() => onChange('schoolId', '')}
                        className={`w-full text-left flex items-center gap-3 p-3.5 rounded-xl border transition-all ${!form.schoolId
                            ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                            : 'border-border hover:bg-muted/20'
                            }`}
                    >
                        <div className={`p-2 rounded-lg shrink-0 ${!form.schoolId ? 'bg-primary/10' : 'bg-muted'}`}>
                            <TrendingUp className={`h-4 w-4 ${!form.schoolId ? 'text-primary' : 'text-muted-foreground'}`} />
                        </div>
                        <div>
                            <p className="font-medium text-sm">Use general cutoffs only</p>
                            <p className="text-xs text-muted-foreground">Check against JAMB nationwide benchmark</p>
                        </div>
                        {!form.schoolId && <CheckCircle2 className="h-4 w-4 text-primary ml-auto shrink-0" />}
                    </button>

                    {(schoolsData?.items ?? []).map(school => (
                        <button
                            key={school.id}
                            onClick={() => onChange('schoolId', school.id)}
                            className={`w-full text-left flex items-center gap-3 p-3.5 rounded-xl border transition-all ${form.schoolId === school.id
                                ? 'border-primary bg-primary/5 ring-2 ring-primary/20'
                                : 'border-border hover:bg-muted/20'
                                }`}
                        >
                            <div className={`p-2 rounded-lg shrink-0 ${form.schoolId === school.id ? 'bg-primary/10' : 'bg-muted'}`}>
                                <School className={`h-4 w-4 ${form.schoolId === school.id ? 'text-primary' : 'text-muted-foreground'}`} />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-medium text-sm">{school.name}</p>
                                <p className="text-xs text-muted-foreground">
                                    {school.category?.name ?? ''} · {school.ownership}
                                </p>
                            </div>
                            {form.schoolId === school.id && <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}

// ── Step 4: Review ────────────────────────────────────────────
function Step4({
    form, subjects, courses, schools,
}: {
    form: FormState
    subjects: any[]
    courses: any[]
    schools: any[]
}) {
    const course = courses.find(c => c.id === form.courseId)
    const school = schools.find(s => s.id === form.schoolId)

    const getSubjectName = (id: string) => subjects.find(s => s.id === id)?.name ?? id
    const GRADE_MAP: Record<number, string> = { 1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6' }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-semibold mb-1">Review & Confirm</h2>
                <p className="text-sm text-muted-foreground">Check your details before running the eligibility check.</p>
            </div>

            {/* JAMB */}
            <Card>
                <CardContent className="p-5 space-y-3">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">JAMB Details</p>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div><span className="text-muted-foreground">Name</span><p className="font-medium mt-0.5">{form.fullName || '—'}</p></div>
                        <div><span className="text-muted-foreground">Score</span><p className="font-medium mt-0.5">{form.jambScore || '—'}</p></div>
                        <div><span className="text-muted-foreground">Year</span><p className="font-medium mt-0.5">{form.jambYear || '—'}</p></div>
                        <div><span className="text-muted-foreground">Sittings</span><p className="font-medium mt-0.5">{form.sittings || '—'}</p></div>
                    </div>
                </CardContent>
            </Card>

            {/* JAMB Subjects */}
            <Card>
                <CardContent className="p-5 space-y-3">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">JAMB Subjects</p>
                    <div className="flex flex-wrap gap-2">
                        {form.jambSubjects.map((j, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                                {getSubjectName(j.subjectId)}{j.score ? ` (${j.score})` : ''}
                            </Badge>
                        ))}
                        {form.jambSubjects.length === 0 && <p className="text-sm text-muted-foreground">None added</p>}
                    </div>
                </CardContent>
            </Card>

            {/* O'Level */}
            <Card>
                <CardContent className="p-5 space-y-3">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">O'Level Results</p>
                    <div className="flex flex-wrap gap-2">
                        {form.olevelResults.map((r, i) => (
                            <Badge key={i} variant="secondary" className="text-xs">
                                {getSubjectName(r.subjectId)} — {GRADE_MAP[r.grade]}
                                {r.sitting === 2 && ' (2nd)'}
                            </Badge>
                        ))}
                        {form.olevelResults.length === 0 && <p className="text-sm text-muted-foreground">None added</p>}
                    </div>
                </CardContent>
            </Card>

            {/* Course + School */}
            <Card>
                <CardContent className="p-5 space-y-3">
                    <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Course & School</p>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                            <span className="text-muted-foreground">Course</span>
                            <p className="font-medium mt-0.5">{course?.name ?? '—'}</p>
                        </div>
                        <div>
                            <span className="text-muted-foreground">School</span>
                            <p className="font-medium mt-0.5">{school?.name ?? 'General cutoffs only'}</p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}

// ── Validation per step ───────────────────────────────────────
function validateStep(step: number, form: FormState): string | null {
    if (step === 1) {
        if (!form.jambScore) return 'Please enter your JAMB score.'
        if (!form.jambYear) return 'Please select your JAMB year.'
        if (form.jambSubjects.length !== 4) return `You must add exactly 4 JAMB subjects. Currently have ${form.jambSubjects.length}.`

        const missingSubjects = form.jambSubjects.filter(j => !j.subjectId || j.subjectId === '')
        if (missingSubjects.length > 0) return `All JAMB subjects must be selected. ${missingSubjects.length} subject(s) missing.`

        if (form.olevelResults.length < 5) return `You must enter at least 5 O'Level subjects. Currently have ${form.olevelResults.length}.`

        const missingOlevel = form.olevelResults.filter(r => !r.subjectId || r.subjectId === '')
        if (missingOlevel.length > 0) return `All O'Level rows must have a subject selected. ${missingOlevel.length} row(s) missing.`

        return null
    }
    if (step === 2) {
        if (!form.courseId) return 'Please select a course.'
        return null
    }
    if (step === 3) {
        if (!form.admissionYearId) return 'Please select an admission year.'
        return null
    }
    return null
}

// ── Main Page ─────────────────────────────────────────────────
export default function CheckPage() {
    const router = useRouter()
    const [step, setStep] = useState(1)
    const [submitting, setSubmitting] = useState(false)
    const [error, setError] = useState<string | null>(null)

    const [form, setForm] = useState<FormState>({
        fullName: '',
        jambScore: '',
        jambYear: '',
        sittings: '1',
        olevelResults: [],
        jambSubjects: [],
        courseId: '',
        schoolId: '',
        admissionYearId: '',
    })

    const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const { data: coursesData } = useCourses({ limit: 100 })
    const { data: schoolsData } = useSchools({ limit: 100 })

    function onChange(key: keyof FormState, value: any) {
        setForm(f => ({ ...f, [key]: value }))
    }

    function handleNext() {
        const err = validateStep(step, form)
        if (err) { setError(err); return }
        setError(null)
        setStep(s => s + 1)
    }

    function handleBack() {
        setError(null)
        setStep(s => s - 1)
    }

    async function handleSubmit() {
        setSubmitting(true)
        setError(null)
        try {
            // 1. Create profile
            const profile = await crosscheckService.profiles.create({
                fullName: form.fullName,
                jambScore: Number(form.jambScore),
                jambYear: Number(form.jambYear),
                sittings: Number(form.sittings),
                olevelResults: form.olevelResults.map(r => ({
                    subjectId: r.subjectId,
                    grade: r.grade,
                    sitting: r.sitting,
                })),
                jambSubjects: form.jambSubjects.map(j => ({
                    subjectId: j.subjectId,
                    score: j.score ? Number(j.score) : undefined,
                })),
            })

            // 2. Run check
            const result = await crosscheckService.check.run({
                profileId: profile.id,
                courseId: form.courseId,
                admissionYearId: form.admissionYearId,
                schoolId: form.schoolId || undefined,
            })

            router.push(`/dashboard/crosscheck/result/${result.id}`)
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Something went wrong. Please try again.')
            setSubmitting(false)
        }
    }

    return (
        <div className="min-h-screen py-10 px-4">
            <div className="max-w-2xl mx-auto">
                {/* Header */}
                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold tracking-tight">Eligibility Check</h1>
                    <p className="text-muted-foreground text-sm mt-1">
                        Step {step} of {STEPS.length} — {STEPS[step - 1].label}
                    </p>
                </div>

                {/* Step indicator */}
                <StepIndicator current={step} />

                {/* Step content */}
                <Card>
                    <CardContent className="p-6 sm:p-8">
                        {error && (
                            <div className="mb-6 p-3 rounded-lg border border-red-200 bg-red-50 dark:bg-red-950/20 text-sm text-red-700 dark:text-red-400">
                                {error}
                            </div>
                        )}

                        {step === 1 && <Step1 form={form} onChange={onChange} />}
                        {step === 2 && <Step2 form={form} onChange={onChange} />}
                        {step === 3 && <Step3 form={form} onChange={onChange} />}
                        {step === 4 && (
                            <Step4
                                form={form}
                                subjects={subjectsData?.items ?? []}
                                courses={coursesData?.items ?? []}
                                schools={schoolsData?.items ?? []}
                            />
                        )}
                    </CardContent>
                </Card>

                {/* Navigation */}
                <div className="flex items-center justify-between mt-6">
                    <Button
                        variant="outline"
                        onClick={handleBack}
                        disabled={step === 1 || submitting}
                    >
                        <ArrowLeft className="h-4 w-4 mr-2" />Back
                    </Button>

                    {step < 4 ? (
                        <Button onClick={handleNext} disabled={submitting}>
                            Continue <ArrowRight className="h-4 w-4 ml-2" />
                        </Button>
                    ) : (
                        <Button onClick={handleSubmit} disabled={submitting} size="lg">
                            {submitting
                                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Checking...</>
                                : <>Run Eligibility Check <ArrowRight className="h-4 w-4 ml-2" /></>}
                        </Button>
                    )}
                </div>
            </div>
        </div>
    )
}
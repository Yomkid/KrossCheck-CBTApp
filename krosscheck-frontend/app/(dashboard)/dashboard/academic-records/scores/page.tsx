'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    AcademicSession,
    AcademicClass,
    AcademicTerm,
    AssessmentType,
    ScoreSheet,
} from '@/lib/services/academic-records.service'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select'
import { useToast } from '@/components/ui/use-toast'
import {
    ChevronRight,
    RefreshCw,
    AlertCircle,
    BarChart2,
    Save,
    Send,
    CheckCircle2,
    Users,
} from 'lucide-react'

export default function ScoresPage() {
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()
    const searchParams = useSearchParams()

    // ─── Context state ────────────────────────────────────────────────────────────
    const [sessions, setSessions] = useState<AcademicSession[]>([])
    const [classes, setClasses] = useState<AcademicClass[]>([])
    const [terms, setTerms] = useState<AcademicTerm[]>([])
    const [classSubjects, setClassSubjects] = useState<
        { id: string; subject: { id: string; name: string; code: string | null } }[]
    >([])

    const [selectedSessionId, setSelectedSessionId] = useState(
        searchParams.get('sessionId') ?? '',
    )
    const [selectedTermId, setSelectedTermId] = useState(
        searchParams.get('termId') ?? '',
    )
    const [selectedClassId, setSelectedClassId] = useState('')
    const [selectedClassSubjectId, setSelectedClassSubjectId] = useState('')

    // ─── Score sheet state ────────────────────────────────────────────────────────
    const [scoreSheet, setScoreSheet] = useState<ScoreSheet | null>(null)
    const [sheetLoading, setSheetLoading] = useState(false)
    const [sheetError, setSheetError] = useState<string | null>(null)

    // Local edits: { [studentId_assessmentTypeId]: score }
    const [edits, setEdits] = useState<Record<string, string>>({})
    const [saving, setSaving] = useState(false)
    const [publishing, setPublishing] = useState(false)

    const base = '/dashboard/academic-records'

    // ─── Load reference data ──────────────────────────────────────────────────────
    useEffect(() => {
        if (!orgId) return
        Promise.allSettled([
            academicRecordsService.sessions.list(orgId, { take: 50 }),
            academicRecordsService.classes.list(orgId, { isActive: true, take: 100 }),
        ]).then(([s, c]) => {
            if (s.status === 'fulfilled') setSessions(s.value.items)
            if (c.status === 'fulfilled') setClasses(c.value.items)
        })
    }, [orgId])

    // Load terms when session changes
    useEffect(() => {
        if (!orgId || !selectedSessionId) { setTerms([]); return }
        academicRecordsService.terms
            .list(orgId, selectedSessionId, { take: 10 })
            .then((d) => setTerms(d.items))
            .catch(() => { })
    }, [orgId, selectedSessionId])

    // Load class subjects when class changes
    useEffect(() => {
        if (!orgId || !selectedClassId) { setClassSubjects([]); return }
        academicRecordsService.classes
            .listSubjects(orgId, selectedClassId)
            .then((d) =>
                setClassSubjects(
                    d
                        .filter((cs) => cs.isActive && cs.subject)
                        .map((cs) => ({ id: cs.id, subject: cs.subject! })),
                ),
            )
            .catch(() => { })
    }, [orgId, selectedClassId])

    // ─── Load score sheet ─────────────────────────────────────────────────────────
    const loadScoreSheet = useCallback(async () => {
        if (!orgId || !selectedClassSubjectId || !selectedTermId) return
        setSheetLoading(true)
        setSheetError(null)
        setEdits({})
        try {
            const data = await academicRecordsService.scores.getScoreSheet(
                orgId,
                selectedClassSubjectId,
                selectedTermId,
            )
            setScoreSheet(data)
        } catch (err: any) {
            setSheetError(err?.response?.data?.message || 'Failed to load score sheet')
        } finally {
            setSheetLoading(false)
        }
    }, [orgId, selectedClassSubjectId, selectedTermId])

    useEffect(() => {
        if (selectedClassSubjectId && selectedTermId) loadScoreSheet()
        else setScoreSheet(null)
    }, [loadScoreSheet])

    // ─── Edit cell ────────────────────────────────────────────────────────────────
    const editKey = (studentId: string, assessmentTypeId: string) =>
        `${studentId}_${assessmentTypeId}`

    const getCellValue = (
        studentId: string,
        assessmentTypeId: string,
        existingScore: number | null,
    ) => {
        const key = editKey(studentId, assessmentTypeId)
        return key in edits ? edits[key] : existingScore !== null ? String(existingScore) : ''
    }

    const handleCellChange = (
        studentId: string,
        assessmentTypeId: string,
        value: string,
    ) => {
        setEdits((prev) => ({ ...prev, [editKey(studentId, assessmentTypeId)]: value }))
    }

    // ─── Save all edits ───────────────────────────────────────────────────────────
    const handleSave = async () => {
        if (!orgId || !scoreSheet || !selectedTermId) return
        const entries = Object.entries(edits)
            .map(([key, val]) => {
                const [studentId, assessmentTypeId] = key.split('_')
                const score = parseFloat(val)
                if (isNaN(score)) return null
                return { studentId, assessmentTypeId, score }
            })
            .filter(Boolean) as { studentId: string; assessmentTypeId: string; score: number }[]

        if (!entries.length) {
            toast({ title: 'No changes to save' })
            return
        }

        setSaving(true)
        try {
            const result = await academicRecordsService.scores.bulkUpsert(orgId, {
                classSubjectId: selectedClassSubjectId,
                termId: selectedTermId,
                entries,
            })
            toast({
                title: `${result.saved} score${result.saved !== 1 ? 's' : ''} saved`,
                description: result.errors.length > 0
                    ? `${result.errors.length} failed.`
                    : undefined,
            })
            setEdits({})
            loadScoreSheet()
        } catch (err: any) {
            toast({
                title: 'Save failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setSaving(false)
        }
    }

    // ─── Publish batch ────────────────────────────────────────────────────────────
    const handlePublish = async () => {
        if (!orgId || !selectedClassSubjectId || !selectedTermId) return
        setPublishing(true)
        try {
            const result = await academicRecordsService.scores.publishBatch(orgId, {
                classSubjectId: selectedClassSubjectId,
                termId: selectedTermId,
            })
            toast({ title: `${result.published} score${result.published !== 1 ? 's' : ''} published` })
            loadScoreSheet()
        } catch (err: any) {
            toast({
                title: 'Publish failed',
                description: err?.response?.data?.message || 'Please try again',
                variant: 'destructive',
            })
        } finally {
            setPublishing(false)
        }
    }

    const hasEdits = Object.keys(edits).length > 0
    const allPublished =
        scoreSheet?.rows && scoreSheet.rows.length > 0 &&
        scoreSheet.rows.every((r) => r.scores.every((s) => s.isPublished))

    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <Link href={base} className="hover:text-gray-700">Academic Records</Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">Score Entry</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Score Entry</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            Enter and manage student scores per subject and term
                        </p>
                    </div>
                    {scoreSheet && (
                        <div className="flex items-center gap-2">
                            {hasEdits && (
                                <Button
                                    onClick={handleSave}
                                    disabled={saving}
                                    variant="outline"
                                    className="gap-2"
                                >
                                    {saving
                                        ? <RefreshCw size={14} className="animate-spin" />
                                        : <Save size={14} />}
                                    Save changes
                                </Button>
                            )}
                            <Button
                                onClick={handlePublish}
                                disabled={publishing || allPublished}
                                className="bg-blue-600 hover:bg-blue-700 gap-2"
                            >
                                {publishing
                                    ? <RefreshCw size={14} className="animate-spin" />
                                    : <Send size={14} />}
                                {allPublished ? 'All published' : 'Publish scores'}
                            </Button>
                        </div>
                    )}
                </div>
            </div>

            <div className="px-6 py-6 max-w-6xl mx-auto space-y-5">

                {/* ── Context selectors ── */}
                <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <p className="text-sm font-medium text-gray-700 mb-4">
                        Select context to load score sheet
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {/* Session */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Session
                            </label>
                            <Select
                                value={selectedSessionId}
                                onValueChange={(v) => {
                                    setSelectedSessionId(v)
                                    setSelectedTermId('')
                                }}
                            >
                                <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select session" />
                                </SelectTrigger>
                                <SelectContent>
                                    {sessions.map((s) => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Term */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Term
                            </label>
                            <Select
                                value={selectedTermId}
                                onValueChange={setSelectedTermId}
                            >
                                <SelectTrigger className="bg-white" disabled={!selectedSessionId}>
                                    <SelectValue placeholder="Select term" />
                                </SelectTrigger>
                                <SelectContent>
                                    {terms.map((t) => (
                                        <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Class */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Class
                            </label>
                            <Select
                                value={selectedClassId}
                                onValueChange={(v) => {
                                    setSelectedClassId(v)
                                    setSelectedClassSubjectId('')
                                }}
                            >
                                <SelectTrigger className="bg-white">
                                    <SelectValue placeholder="Select class" />
                                </SelectTrigger>
                                <SelectContent>
                                    {classes.map((c) => (
                                        <SelectItem key={c.id} value={c.id}>
                                            {c.name}{c.section ? ` (${c.section})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        {/* Subject */}
                        <div className="space-y-1.5">
                            <label className="text-xs font-medium text-gray-500 uppercase tracking-wide">
                                Subject
                            </label>
                            <Select
                                value={selectedClassSubjectId}
                                onValueChange={setSelectedClassSubjectId}
                            >
                                <SelectTrigger className="bg-white" disabled={!selectedClassId}>
                                    <SelectValue placeholder="Select subject" />
                                </SelectTrigger>
                                <SelectContent>
                                    {classSubjects.map((cs) => (
                                        <SelectItem key={cs.id} value={cs.id}>
                                            {cs.subject.name}
                                            {cs.subject.code ? ` (${cs.subject.code})` : ''}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </div>

                {/* ── Sheet loading ── */}
                {sheetLoading && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <div className="p-4 border-b border-gray-100">
                            <Skeleton className="h-5 w-48" />
                        </div>
                        <div className="divide-y divide-gray-100">
                            {[...Array(5)].map((_, i) => (
                                <div key={i} className="flex items-center gap-4 px-5 py-3.5">
                                    <Skeleton className="w-8 h-8 rounded-full" />
                                    <Skeleton className="h-4 w-36 flex-1" />
                                    <Skeleton className="h-8 w-20 rounded-lg" />
                                    <Skeleton className="h-8 w-20 rounded-lg" />
                                    <Skeleton className="h-8 w-20 rounded-lg" />
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* ── Sheet error ── */}
                {sheetError && (
                    <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                        <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                        <div className="flex-1">{sheetError}</div>
                        <Button variant="ghost" size="sm" onClick={loadScoreSheet}
                            className="text-red-600 hover:bg-red-100 h-auto py-0">Retry</Button>
                    </div>
                )}

                {/* ── Prompt to select context ── */}
                {!sheetLoading && !scoreSheet && !sheetError && (
                    <div className="bg-white border border-gray-200 rounded-xl p-12 text-center">
                        <div className="w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center mx-auto mb-4">
                            <BarChart2 size={22} className="text-blue-600" />
                        </div>
                        <h3 className="text-base font-semibold text-gray-900 mb-1">
                            Select a context above
                        </h3>
                        <p className="text-sm text-gray-500 max-w-xs mx-auto">
                            Choose a session, term, class and subject to load the score sheet.
                        </p>
                    </div>
                )}

                {/* ── Score sheet ── */}
                {!sheetLoading && scoreSheet && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">

                        {/* Sheet header */}
                        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 bg-gray-50">
                            <div>
                                <p className="text-sm font-semibold text-gray-900">
                                    {scoreSheet.classSubject.subjectName} — {scoreSheet.classSubject.className}
                                </p>
                                <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1.5">
                                    <Users size={11} />
                                    {scoreSheet.rows.length} student{scoreSheet.rows.length !== 1 ? 's' : ''}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {allPublished && (
                                    <Badge className="bg-green-50 text-green-700 border-green-200 text-xs gap-1">
                                        <CheckCircle2 size={11} />
                                        All published
                                    </Badge>
                                )}
                                {hasEdits && (
                                    <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs">
                                        {Object.keys(edits).length} unsaved change{Object.keys(edits).length !== 1 ? 's' : ''}
                                    </Badge>
                                )}
                            </div>
                        </div>

                        {/* Table */}
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-gray-100">
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500 w-8">
                                            #
                                        </th>
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">
                                            Student
                                        </th>
                                        {scoreSheet.assessmentTypes.map((at) => (
                                            <th key={at.id}
                                                className="text-center px-3 py-3 text-xs font-semibold text-gray-500 min-w-[90px]">
                                                {at.name}
                                                <span className="block font-normal text-gray-400">/{at.maxScore}</span>
                                            </th>
                                        ))}
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500 min-w-[60px]">
                                            Total
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {scoreSheet.rows.map((row, idx) => {
                                        const rowTotal = scoreSheet.assessmentTypes.reduce((sum, at) => {
                                            const cell = row.scores.find((s) => s.assessmentTypeId === at.id)
                                            const editedVal = edits[editKey(row.student.id, at.id)]
                                            const val = editedVal !== undefined
                                                ? parseFloat(editedVal)
                                                : cell?.score ?? 0
                                            return sum + (isNaN(val) ? 0 : val)
                                        }, 0)

                                        return (
                                            <tr key={row.student.id} className="hover:bg-gray-50 transition-colors">
                                                <td className="px-5 py-3 text-xs text-gray-400">{idx + 1}</td>
                                                <td className="px-5 py-3">
                                                    <div className="flex items-center gap-2.5">
                                                        <div className="w-7 h-7 rounded-full bg-blue-100 flex items-center justify-center text-xs font-semibold text-blue-700 flex-shrink-0">
                                                            {row.student.firstName?.[0]}{row.student.lastName?.[0]}
                                                        </div>
                                                        <div>
                                                            <p className="font-medium text-gray-900">
                                                                {row.student.firstName} {row.student.lastName}
                                                            </p>
                                                            <p className="text-xs text-gray-400 font-mono">
                                                                {row.student.studentCode}
                                                            </p>
                                                        </div>
                                                    </div>
                                                </td>
                                                {scoreSheet.assessmentTypes.map((at) => {
                                                    const cell = row.scores.find((s) => s.assessmentTypeId === at.id)
                                                    const value = getCellValue(row.student.id, at.id, cell?.score ?? null)
                                                    const isEdited = editKey(row.student.id, at.id) in edits
                                                    const isPublished = cell?.isPublished ?? false

                                                    return (
                                                        <td key={at.id} className="px-3 py-2.5 text-center">
                                                            <div className="relative inline-block">
                                                                <Input
                                                                    type="number"
                                                                    min={0}
                                                                    max={at.maxScore}
                                                                    step={0.5}
                                                                    value={value}
                                                                    onChange={(e) =>
                                                                        handleCellChange(row.student.id, at.id, e.target.value)
                                                                    }
                                                                    className={`w-20 text-center h-8 text-sm transition-colors ${isEdited
                                                                            ? 'border-amber-400 bg-amber-50 focus:ring-amber-300'
                                                                            : isPublished
                                                                                ? 'border-green-200 bg-green-50'
                                                                                : 'bg-white'
                                                                        }`}
                                                                />
                                                                {isPublished && !isEdited && (
                                                                    <CheckCircle2
                                                                        size={10}
                                                                        className="absolute -top-1 -right-1 text-green-500"
                                                                    />
                                                                )}
                                                            </div>
                                                        </td>
                                                    )
                                                })}
                                                <td className="px-3 py-2.5 text-center">
                                                    <span className={`font-semibold text-sm ${rowTotal > 0 ? 'text-gray-900' : 'text-gray-300'
                                                        }`}>
                                                        {rowTotal > 0 ? rowTotal.toFixed(1) : '—'}
                                                    </span>
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {/* Sheet footer */}
                        {scoreSheet.rows.length === 0 && (
                            <div className="text-center py-10 text-sm text-gray-500">
                                No students enrolled in this class for the selected term.
                            </div>
                        )}

                        {scoreSheet.rows.length > 0 && (
                            <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-100 bg-gray-50">
                                <p className="text-xs text-gray-500">
                                    <span className="text-amber-600 font-medium">Amber</span> = unsaved ·{' '}
                                    <span className="text-green-600 font-medium">Green</span> = published
                                </p>
                                <div className="flex gap-2">
                                    {hasEdits && (
                                        <Button size="sm" variant="outline" onClick={handleSave} disabled={saving} className="gap-1.5">
                                            {saving ? <RefreshCw size={12} className="animate-spin" /> : <Save size={12} />}
                                            Save
                                        </Button>
                                    )}
                                    {!allPublished && (
                                        <Button size="sm" onClick={handlePublish} disabled={publishing}
                                            className="bg-blue-600 hover:bg-blue-700 gap-1.5">
                                            {publishing ? <RefreshCw size={12} className="animate-spin" /> : <Send size={12} />}
                                            Publish all
                                        </Button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    )
}
// components/crosscheck/ConsistencyChecker.tsx
'use client'

import { useState } from 'react'
import { useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Button } from '@/components/system/button'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/system/select'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Plus, Trash2, CheckCircle2, XCircle, AlertTriangle, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'

interface JambSubject {
    subjectId: string
}

interface OlevelSubject {
    subjectId: string
    grade: string
}

const GRADE_OPTIONS = [
    { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
    { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
    { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

export default function ConsistencyChecker() {
    const [jambSubjects, setJambSubjects] = useState<JambSubject[]>([
        { subjectId: '' }, { subjectId: '' }, { subjectId: '' }, { subjectId: '' },
    ])
    const [olevelSubjects, setOlevelSubjects] = useState<OlevelSubject[]>([
        { subjectId: '', grade: '6' }, { subjectId: '', grade: '6' }, { subjectId: '', grade: '6' },
        { subjectId: '', grade: '6' }, { subjectId: '', grade: '6' },
    ])
    const [results, setResults] = useState<any>(null)
    const [loading, setLoading] = useState(false)

    const { data: subjects } = useSubjects({
        status: 'active',
        page: 1,      // Add page parameter
        limit: 100
    })

    function updateJambSubject(index: number, value: string) {
        const newSubjects = [...jambSubjects]
        newSubjects[index].subjectId = value
        setJambSubjects(newSubjects)
    }

    function updateOlevelSubject(index: number, field: keyof OlevelSubject, value: string) {
        const newSubjects = [...olevelSubjects]
        newSubjects[index][field] = value
        setOlevelSubjects(newSubjects)
    }

    function addOlevelSubject() {
        setOlevelSubjects([...olevelSubjects, { subjectId: '', grade: '6' }])
    }

    function removeOlevelSubject(index: number) {
        if (olevelSubjects.length <= 5) {
            toast.error('Minimum 5 O\'Level subjects required')
            return
        }
        setOlevelSubjects(olevelSubjects.filter((_, i) => i !== index))
    }

    async function handleCheck() {
        const validJamb = jambSubjects.filter(s => s.subjectId)
        if (validJamb.length !== 4) {
            toast.error('Please select exactly 4 JAMB subjects')
            return
        }

        const validOlevel = olevelSubjects.filter(s => s.subjectId)
        if (validOlevel.length < 5) {
            toast.error('Please enter at least 5 O\'Level subjects')
            return
        }

        setLoading(true)
        try {
            const results = await crosscheckService.consistency.check({
                jambSubjects: validJamb.map(s => ({ subjectId: s.subjectId })),
                olevelResults: validOlevel.map(s => ({
                    subjectId: s.subjectId,
                    grade: parseInt(s.grade),
                })),
            })
            setResults(results)

            if (results.isValid) {
                toast.success('All JAMB subjects are valid!')
            } else {
                toast.error(`${results.inconsistencies.length} JAMB subject(s) need attention`)
            }
        } catch (error: any) {
            toast.error(error?.message || 'Failed to check consistency')
        } finally {
            setLoading(false)
        }
    }

    function getGradeColor(grade: number): string {
        if (grade <= 6) return 'text-green-600 bg-green-50'
        if (grade <= 8) return 'text-amber-600 bg-amber-50'
        return 'text-red-600 bg-red-50'
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader>
                    <CardTitle>JAMB & O'Level Consistency Check</CardTitle>
                    <CardDescription>
                        Verify that your JAMB subjects are backed by credit passes in your O'Level results
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                        {/* JAMB Subjects */}
                        <div className="space-y-3">
                            <Label className="text-base font-semibold">JAMB Subjects (4 required)</Label>
                            <div className="space-y-2">
                                {jambSubjects.map((subject, idx) => (
                                    <Select key={idx} value={subject.subjectId} onValueChange={(v) => updateJambSubject(idx, v)}>
                                        <SelectTrigger>
                                            <SelectValue placeholder={`Subject ${idx + 1}`} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {subjects?.items.map(s => (
                                                <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                ))}
                            </div>
                        </div>

                        {/* O'Level Subjects */}
                        <div className="space-y-3">
                            <div className="flex items-center justify-between">
                                <Label className="text-base font-semibold">O'Level Subjects (Minimum 5)</Label>
                                <Button size="sm" variant="outline" onClick={addOlevelSubject}>
                                    <Plus className="h-3.5 w-3.5 mr-1" />
                                    Add Subject
                                </Button>
                            </div>
                            <div className="space-y-2 max-h-80 overflow-y-auto pr-2">
                                {olevelSubjects.map((subject, idx) => (
                                    <div key={idx} className="flex gap-2">
                                        <span className="text-xs font-medium text-muted-foreground w-6 mt-2">{idx + 1}</span>
                                        <Select value={subject.subjectId} onValueChange={(v) => updateOlevelSubject(idx, 'subjectId', v)}>
                                            <SelectTrigger className="flex-1">
                                                <SelectValue placeholder="Select subject" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {subjects?.items.map(s => (
                                                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Select value={subject.grade} onValueChange={(v) => updateOlevelSubject(idx, 'grade', v)}>
                                            <SelectTrigger className="w-24">
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {GRADE_OPTIONS.map(g => (
                                                    <SelectItem key={g.value} value={String(g.value)}>{g.label}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <Button
                                            size="icon"
                                            variant="ghost"
                                            className="h-9 w-9 text-red-500 shrink-0"
                                            onClick={() => removeOlevelSubject(idx)}
                                            disabled={olevelSubjects.length <= 5}
                                        >
                                            <Trash2 className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                ))}
                            </div>
                            <p className="text-xs text-muted-foreground">
                                Credit pass is C6 or better (grades 1-6)
                            </p>
                        </div>
                    </div>

                    <Button onClick={handleCheck} disabled={loading} className="w-full md:w-auto">
                        {loading ? <ShieldCheck className="h-4 w-4 mr-2 animate-spin" /> : <ShieldCheck className="h-4 w-4 mr-2" />}
                        Check Consistency
                    </Button>
                </CardContent>
            </Card>

            {/* Results */}
            {loading && (
                <Card>
                    <CardContent className="p-6">
                        <div className="space-y-3">
                            <Skeleton className="h-6 w-48" />
                            <Skeleton className="h-4 w-full" />
                            <Skeleton className="h-4 w-3/4" />
                        </div>
                    </CardContent>
                </Card>
            )}

            {results && (
                <Card className={results.isValid ? 'border-emerald-200' : 'border-amber-200'}>
                    <CardContent className="p-6">
                        {/* Status Header */}
                        <div className="flex items-center gap-3 mb-6 pb-4 border-b">
                            {results.isValid ? (
                                <>
                                    <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                                    <div>
                                        <h2 className="text-xl font-semibold text-emerald-700">All JAMB Subjects Valid!</h2>
                                        <p className="text-sm text-muted-foreground">
                                            Your JAMB subjects are backed by credit passes in your O'Level results
                                        </p>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <XCircle className="h-8 w-8 text-red-500" />
                                    <div>
                                        <h2 className="text-xl font-semibold text-red-700">Issues Found</h2>
                                        <p className="text-sm text-muted-foreground">
                                            {results.summary.invalidCount} of {results.summary.totalJambSubjects} JAMB subjects need attention
                                        </p>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Valid Subjects */}
                        {results.validSubjects.length > 0 && (
                            <div className="mb-6">
                                <h3 className="font-medium mb-3 flex items-center gap-2">
                                    <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                                    Valid Subjects ({results.validSubjects.length})
                                </h3>
                                <div className="flex flex-wrap gap-2">
                                    {results.validSubjects.map((subject: any) => (
                                        <Badge key={subject.subjectId} className="bg-green-50 text-green-700 border-green-200">
                                            {subjects?.items.find(s => s.id === subject.subjectId)?.name}
                                            <span className="ml-1 text-xs">({subject.gradeText})</span>
                                        </Badge>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Inconsistencies */}
                        {results.inconsistencies.length > 0 && (
                            <div className="mb-6">
                                <h3 className="font-medium mb-3 flex items-center gap-2">
                                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                                    Issues to Address ({results.inconsistencies.length})
                                </h3>
                                <div className="space-y-3">
                                    {results.inconsistencies.map((issue: any, idx: number) => (
                                        <div key={idx} className="p-3 bg-red-50 rounded-lg">
                                            <div className="flex items-start gap-2">
                                                <XCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                                                <div>
                                                    <p className="font-medium text-red-700">
                                                        {subjects?.items.find(s => s.id === issue.subjectId)?.name || issue.subjectId}
                                                    </p>
                                                    <p className="text-sm text-red-600">{issue.issue}</p>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Summary Stats */}
                        <div className="grid grid-cols-3 gap-4 pt-4 border-t">
                            <div className="text-center">
                                <p className="text-2xl font-bold">{results.summary.totalJambSubjects}</p>
                                <p className="text-xs text-muted-foreground">Total JAMB Subjects</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-green-600">{results.summary.validCount}</p>
                                <p className="text-xs text-muted-foreground">Valid Subjects</p>
                            </div>
                            <div className="text-center">
                                <p className="text-2xl font-bold text-red-600">{results.summary.invalidCount}</p>
                                <p className="text-xs text-muted-foreground">Invalid Subjects</p>
                            </div>
                        </div>

                        {/* Recommendation */}
                        {!results.isValid && (
                            <div className="mt-4 p-3 bg-amber-50 rounded-lg">
                                <p className="text-sm text-amber-700">
                                    <strong>Recommendation:</strong> Consider changing your JAMB subjects to match subjects you have credit passes in,
                                    or improve your O'Level grades in the required subjects.
                                </p>
                            </div>
                        )}
                    </CardContent>
                </Card>
            )}
        </div>
    )
}
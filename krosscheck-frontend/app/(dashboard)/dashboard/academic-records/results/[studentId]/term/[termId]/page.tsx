'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import {
    academicRecordsService,
    StudentReportCard,
} from '@/lib/services/academic-records.service'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import {
    ChevronRight,
    RefreshCw,
    AlertCircle,
    Download,
    Award,
    User,
    ArrowLeft,
} from 'lucide-react'

const GRADE_COLOR: Record<string, string> = {
    A: 'text-green-700 bg-green-50 border-green-200',
    B: 'text-blue-700 bg-blue-50 border-blue-200',
    C: 'text-amber-700 bg-amber-50 border-amber-200',
    D: 'text-orange-700 bg-orange-50 border-orange-200',
    E: 'text-red-600 bg-red-50 border-red-200',
    F: 'text-red-700 bg-red-100 border-red-300',
}

export default function StudentReportCardPage() {
    const params = useParams()
    const studentId = params?.studentId as string
    const termId = params?.termId as string
    const { org: activeOrg } = useAuth()
    const orgId = activeOrg?.id
    const { toast } = useToast()

    const [report, setReport] = useState<StudentReportCard | null>(null)
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    const base = '/dashboard/academic-records'

    useEffect(() => {
        if (!orgId || !studentId || !termId) return
        setLoading(true)
        setError(null)
        academicRecordsService.results
            .getStudentReport(orgId, studentId, termId)
            .then(setReport)
            .catch((err: any) => {
                setError(err?.response?.data?.message || 'Failed to load report card')
            })
            .finally(() => setLoading(false))
    }, [orgId, studentId, termId])

    const handleDownload = () => {
        toast({
            title: 'PDF download',
            description: 'PDF generation coming soon. Connect your PDF service here.',
        })
    }

    if (loading) {
        return (
            <div className="min-h-screen bg-[#fafaf9] px-6 py-6 max-w-4xl mx-auto space-y-6">
                <Skeleton className="h-6 w-64" />
                <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
                    <Skeleton className="h-8 w-48" />
                    <Skeleton className="h-4 w-64" />
                    <Skeleton className="h-4 w-40" />
                </div>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                    {[...Array(5)].map((_, i) => (
                        <div key={i} className="flex gap-4 px-5 py-3.5 border-b border-gray-100">
                            <Skeleton className="h-4 w-40 flex-1" />
                            <Skeleton className="h-4 w-12" />
                            <Skeleton className="h-4 w-12" />
                            <Skeleton className="h-4 w-12" />
                            <Skeleton className="h-4 w-8" />
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    if (error) {
        return (
            <div className="min-h-screen bg-[#fafaf9] px-6 py-6 max-w-4xl mx-auto">
                <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
                    <AlertCircle size={16} className="mt-0.5 flex-shrink-0" />
                    <div className="flex-1">{error}</div>
                </div>
            </div>
        )
    }

    if (!report) return null

    const { student, term, summary, results } = report

    const studentName = student.user
        ? `${student.user.firstName} ${student.user.lastName}`
        : student.studentCode

    return (
        <div className="min-h-screen bg-[#fafaf9]">

            {/* ── Header ── */}
            <div className="border-b border-gray-200 bg-white px-6 py-4">
                <div className="flex items-center justify-between gap-4 flex-wrap">
                    <div>
                        <nav className="flex items-center gap-2 text-sm text-gray-500 mb-1 flex-wrap">
                            <Link href={base} className="hover:text-gray-700">Academic Records</Link>
                            <ChevronRight size={14} />
                            <Link href={`${base}/results`} className="hover:text-gray-700">Results</Link>
                            <ChevronRight size={14} />
                            <span className="text-gray-900 font-medium">{studentName}</span>
                        </nav>
                        <h1 className="text-2xl font-semibold text-gray-900">Report Card</h1>
                        <p className="text-sm text-gray-500 mt-0.5">
                            {term.name} · {term.session?.id}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="outline" asChild className="gap-2">
                            <Link href={`${base}/students/${studentId}`}>
                                <ArrowLeft size={14} />
                                Back to profile
                            </Link>
                        </Button>
                        <Button onClick={handleDownload} className="bg-blue-600 hover:bg-blue-700 gap-2">
                            <Download size={14} />
                            Download PDF
                        </Button>
                    </div>
                </div>
            </div>

            <div className="px-6 py-6 max-w-4xl mx-auto space-y-6">

                {/* ── Student card ── */}
                <div className="bg-white border border-gray-200 rounded-xl p-6">
                    <div className="flex items-start gap-5">
                        {/* Passport photo */}
                        <div className="w-20 h-24 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center flex-shrink-0 overflow-hidden">
                            {student.passportUrl ? (
                                <img
                                    src={student.passportUrl}
                                    alt={studentName}
                                    className="w-full h-full object-cover"
                                />
                            ) : (
                                <User size={28} className="text-gray-300" />
                            )}
                        </div>

                        <div className="flex-1 min-w-0">
                            <div className="flex items-start justify-between gap-4 flex-wrap">
                                <div>
                                    <h2 className="text-xl font-semibold text-gray-900">{studentName}</h2>
                                    <p className="text-sm text-gray-500 font-mono mt-0.5">{student.studentCode}</p>
                                </div>
                                {summary && (
                                    <div className="text-right">
                                        <p className="text-2xl font-bold text-gray-900">
                                            {summary.average?.toFixed(1)}%
                                        </p>
                                        <p className="text-xs text-gray-500">Overall average</p>
                                    </div>
                                )}
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-4 pt-4 border-t border-gray-100">
                                {[
                                    {
                                        label: 'Term',
                                        value: term.name,
                                    },
                                    {
                                        label: 'Subjects',
                                        value: summary?.totalSubjects ?? results.length,
                                    },
                                    {
                                        label: 'Position',
                                        value: summary?.positionInClass
                                            ? `#${summary.positionInClass} of ${summary.classSize ?? '?'}`
                                            : '—',
                                    },
                                    {
                                        label: 'Status',
                                        value: (
                                            <Badge
                                                variant="outline"
                                                className={`text-xs ${summary?.status === 'PUBLISHED'
                                                        ? 'text-green-700 bg-green-50 border-green-200'
                                                        : 'text-gray-600 bg-gray-50 border-gray-200'
                                                    }`}
                                            >
                                                {summary?.status ?? 'Draft'}
                                            </Badge>
                                        ),
                                    },
                                ].map((item) => (
                                    <div key={item.label}>
                                        <p className="text-xs text-gray-500 mb-0.5">{item.label}</p>
                                        <p className="text-sm font-semibold text-gray-900">{item.value}</p>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>

                {/* ── Results table ── */}
                {results.length > 0 && (
                    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        <div className="px-5 py-3.5 border-b border-gray-100 bg-gray-50">
                            <p className="text-sm font-semibold text-gray-900">Subject Results</p>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b border-gray-100">
                                        <th className="text-left px-5 py-3 text-xs font-semibold text-gray-500">Subject</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">CA</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">Exam</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">Total</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">%</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">Grade</th>
                                        <th className="text-left px-3 py-3 text-xs font-semibold text-gray-500">Remark</th>
                                        <th className="text-center px-3 py-3 text-xs font-semibold text-gray-500">Position</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100">
                                    {results.map((result) => {
                                        const gradeLetter = result.grade?.charAt(0) ?? ''
                                        const gradeClass = GRADE_COLOR[gradeLetter] ?? 'text-gray-600 bg-gray-50 border-gray-200'
                                        return (
                                            <tr key={result.id} className="hover:bg-gray-50">
                                                <td className="px-5 py-3">
                                                    <p className="font-medium text-gray-900">
                                                        {result.classSubject?.subject?.name ?? '—'}
                                                    </p>
                                                    {result.classSubject?.subject?.code && (
                                                        <p className="text-xs text-gray-400 font-mono">
                                                            {result.classSubject.subject.code}
                                                        </p>
                                                    )}
                                                </td>
                                                <td className="px-3 py-3 text-center text-gray-700">
                                                    {result.caTotal ?? '—'}
                                                </td>
                                                <td className="px-3 py-3 text-center text-gray-700">
                                                    {result.examScore ?? '—'}
                                                </td>
                                                <td className="px-3 py-3 text-center font-semibold text-gray-900">
                                                    {result.totalScore ?? '—'}
                                                </td>
                                                <td className="px-3 py-3 text-center text-gray-700">
                                                    {result.percentage != null ? `${result.percentage.toFixed(1)}%` : '—'}
                                                </td>
                                                <td className="px-3 py-3 text-center">
                                                    {result.grade ? (
                                                        <Badge variant="outline" className={`text-xs ${gradeClass}`}>
                                                            {result.grade}
                                                        </Badge>
                                                    ) : '—'}
                                                </td>
                                                <td className="px-3 py-3 text-xs text-gray-500">
                                                    {result.remark ?? '—'}
                                                </td>
                                                <td className="px-3 py-3 text-center text-gray-700">
                                                    {result.position ? `#${result.position}` : '—'}
                                                </td>
                                            </tr>
                                        )
                                    })}
                                </tbody>
                                {/* Totals row */}
                                <tfoot>
                                    <tr className="border-t-2 border-gray-200 bg-gray-50">
                                        <td className="px-5 py-3 font-semibold text-gray-900">Total / Average</td>
                                        <td className="px-3 py-3 text-center font-semibold text-gray-900">
                                            {results.reduce((s, r) => s + (r.caTotal ?? 0), 0).toFixed(1)}
                                        </td>
                                        <td className="px-3 py-3 text-center font-semibold text-gray-900">
                                            {results.reduce((s, r) => s + (r.examScore ?? 0), 0).toFixed(1)}
                                        </td>
                                        <td className="px-3 py-3 text-center font-semibold text-gray-900">
                                            {results.reduce((s, r) => s + (r.totalScore ?? 0), 0).toFixed(1)}
                                        </td>
                                        <td className="px-3 py-3 text-center font-semibold text-gray-900">
                                            {summary?.average != null ? `${summary.average.toFixed(1)}%` : '—'}
                                        </td>
                                        <td colSpan={3} />
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                    </div>
                )}

                {/* ── Remarks ── */}
                {summary && (summary.teacherRemark || summary.principalRemark) && (
                    <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
                        <p className="text-sm font-semibold text-gray-900">Remarks</p>
                        {summary.teacherRemark && (
                            <div>
                                <p className="text-xs text-gray-500 mb-1">Class Teacher</p>
                                <p className="text-sm text-gray-700 italic">"{summary.teacherRemark}"</p>
                            </div>
                        )}
                        {summary.principalRemark && (
                            <div>
                                <p className="text-xs text-gray-500 mb-1">Principal</p>
                                <p className="text-sm text-gray-700 italic">"{summary.principalRemark}"</p>
                            </div>
                        )}
                    </div>
                )}

                {/* ── Award row for top performers ── */}
                {summary?.positionInClass === 1 && (
                    <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl px-5 py-4">
                        <Award size={20} className="text-amber-600 flex-shrink-0" />
                        <p className="text-sm font-medium text-amber-900">
                            🏆 <strong>{studentName}</strong> ranked 1st in class this term. Outstanding performance!
                        </p>
                    </div>
                )}
            </div>
        </div>
    )
}
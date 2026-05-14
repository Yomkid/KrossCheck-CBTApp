'use client'

import { useState } from 'react'
import { Plus, Trash2, ChevronRight } from 'lucide-react'
import { 
    // useSubjects, 
    useSchools, 
    useAdmissionYears 
} from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type { FinderResult } from '../page'
import { SubjectSearchSelect } from '@/components/crosscheck/subject-search-select'

interface JambSubject { subjectId: string; score: string }

interface Props {
    onResult: (r: FinderResult) => void
    onLoading: (v: boolean) => void
}

export function JambOnlyFinder({ onResult, onLoading }: Props) {
    const [subjects, setSubjects] = useState<JambSubject[]>([
        { subjectId: '', score: '' }, { subjectId: '', score: '' },
        { subjectId: '', score: '' }, { subjectId: '', score: '' },
    ])
    const [jambScore, setJambScore] = useState('')
    const [school, setSchool] = useState('')
    const [year, setYear] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    // const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const { data: schools } = useSchools({ limit: 100 })
    const { data: years } = useAdmissionYears()
    const activeYear = years?.find(y => y.isActive)

    function update(i: number, k: keyof JambSubject, v: string) {
        const r = [...subjects]; r[i] = { ...r[i], [k]: v }; setSubjects(r)
    }

    async function handleSubmit() {
        const valid = subjects.filter(s => s.subjectId)
        if (valid.length !== 4) { setError(`Select exactly 4 JAMB subjects (${valid.length} selected).`); return }
        setError(null); setBusy(true); onLoading(true)
        try {
            const data = await crosscheckService.jambOnly.check({
                jambSubjects: valid.map(s => ({ subjectId: s.subjectId, score: s.score ? Number(s.score) : undefined })),
                jambScore: jambScore ? Number(jambScore) : undefined,
                schoolId: school || undefined,
                admissionYearId: year || activeYear?.id || '',
            })
            const eligible = data.filter((r: any) => r.eligible).length
            onResult({ tab: 'jamb', data, meta: { total: data.length, eligible } })
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Something went wrong.')
            onLoading(false)
        } finally { setBusy(false) }
    }

    return (
        <>
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">

                {/* JAMB subjects */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-[13px] font-medium text-stone-900">JAMB Subjects</div>
                            <div className="text-[12px] text-stone-500 mt-0.5">Select exactly 4. English is compulsory.</div>
                        </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        {subjects.map((s, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                                <span className="text-[11px] font-bold text-stone-400 min-w-[16px] text-right">{i + 1}</span>
                                {/* <select
                                    value={s.subjectId} onChange={e => update(i, 'subjectId', e.target.value)}
                                    className="flex-1 h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none"
                                >
                                    <option value="">Subject</option>
                                    {subjectsData?.items.map(sub => (
                                        <option key={sub.id} value={sub.id}>{sub.name}{sub.isGlobalCompulsory ? ' ★' : ''}</option>
                                    ))}
                                </select> */}
                                <SubjectSearchSelect
                                    value={s.subjectId}
                                    onChange={(id) => update(i, 'subjectId', id)}
                                    placeholder="Subject"
                                    showRequiredStar
                                />
                                <input
                                    type="number" min={0} max={100} placeholder="Score"
                                    value={s.score} onChange={e => update(i, 'score', e.target.value)}
                                    className="w-16 h-9 border border-stone-200 rounded-sm px-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                                />
                            </div>
                        ))}
                    </div>
                    <div className={`text-[11px] font-medium ${subjects.filter(s => s.subjectId).length === 4 ? 'text-green-700' : 'text-amber-700'}`}>
                        {subjects.filter(s => s.subjectId).length} / 4 subjects selected
                    </div>
                </div>

                {/* Optional filters */}
                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Total JAMB Score (optional)</label>
                    <input
                        type="number" min={0} max={400} placeholder="e.g. 280"
                        value={jambScore} onChange={e => setJambScore(e.target.value)}
                        className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full"
                    />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">School</label>
                        <select value={school} onChange={e => setSchool(e.target.value)}
                            className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                            <option value="">All schools</option>
                            {schools?.items.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                        <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Admission Year</label>
                        <select value={year} onChange={e => setYear(e.target.value)}
                            className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                            <option value="">Select year</option>
                            {years?.map(y => <option key={y.id} value={y.id}>{y.year}{y.isActive ? ' (Current)' : ''}</option>)}
                        </select>
                    </div>
                </div>

                {error && (
                    <div className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2.5">{error}</div>
                )}
            </div>

            <div className="shrink-0 flex justify-end px-5 py-3.5 border-t border-stone-200">
                <button onClick={handleSubmit} disabled={busy}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors cursor-pointer">
                    {busy ? 'Searching…' : <>Find Courses <ChevronRight size={14} /></>}
                </button>
            </div>
        </>
    )
}
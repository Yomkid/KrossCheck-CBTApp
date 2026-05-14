'use client'

import { useState } from 'react'
import { Plus, Trash2, ChevronRight } from 'lucide-react'
import {
    // useSubjects, 
    useAdmissionYears
} from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type { FinderResult } from '../page'
import { SubjectSearchSelect } from '@/components/crosscheck/subject-search-select'

interface OlevelSubject { subjectId: string; grade: number; sitting: number }

const GRADES = [
    { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
    { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
    { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

interface Props {
    onResult: (r: FinderResult) => void
    onLoading: (v: boolean) => void
}

export function OlevelOnlyFinder({ onResult, onLoading }: Props) {
    const [subjects, setSubjects] = useState<OlevelSubject[]>([
        { subjectId: '', grade: 6, sitting: 1 },
        { subjectId: '', grade: 6, sitting: 1 },
        { subjectId: '', grade: 6, sitting: 1 },
        { subjectId: '', grade: 6, sitting: 1 },
        { subjectId: '', grade: 6, sitting: 1 },
    ])
    const [twoSittings, setTwoSittings] = useState(false)
    const [year, setYear] = useState('')
    const [error, setError] = useState<string | null>(null)
    const [busy, setBusy] = useState(false)

    // const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
    const { data: years } = useAdmissionYears()
    const activeYear = years?.find(y => y.isActive)

    function update(i: number, k: keyof OlevelSubject, v: any) {
        const r = [...subjects]; r[i] = { ...r[i], [k]: v }; setSubjects(r)
    }
    function add() { setSubjects(s => [...s, { subjectId: '', grade: 6, sitting: 1 }]) }
    function remove(i: number) { if (subjects.length > 5) setSubjects(s => s.filter((_, idx) => idx !== i)) }

    async function handleSubmit() {
        const valid = subjects.filter(s => s.subjectId)
        if (valid.length < 5) { setError(`Add at least 5 O'Level subjects (${valid.length} filled).`); return }
        setError(null); setBusy(true); onLoading(true)
        try {
            const data = await crosscheckService.olevelOnly.check({
                olevelResults: valid.map(s => ({ subjectId: s.subjectId, grade: s.grade, sitting: s.sitting })),
                sittings: twoSittings ? 2 : 1,
                admissionYearId: year || activeYear?.id || '',
            })
            const eligible = data.filter((r: any) => r.eligible).length
            onResult({ tab: 'olevel', data, meta: { total: data.length, eligible } })
        } catch (e: any) {
            setError(e?.response?.data?.message || 'Something went wrong.')
            onLoading(false)
        } finally { setBusy(false) }
    }

    return (
        <>
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">

                {/* O'Level rows */}
                <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between">
                        <div>
                            <div className="text-[13px] font-medium text-stone-900">O'Level Results</div>
                            <div className="text-[12px] text-stone-500 mt-0.5">Minimum 5 subjects required.</div>
                        </div>
                        <button onClick={add}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors">
                            <Plus size={12} /> Add
                        </button>
                    </div>

                    <div className="flex flex-col gap-1.5">
                        {subjects.map((s, i) => (
                            <div key={i} className="flex items-center gap-1.5">
                                {/* <select value={s.subjectId} onChange={e => update(i, 'subjectId', e.target.value)}
                                    className="flex-1 h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                                    <option value="">Subject</option>
                                    {subjectsData?.items.map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                                </select> */}
                                <SubjectSearchSelect
                                    value={s.subjectId}
                                    onChange={(id) => update(i, 'subjectId', id)}
                                    placeholder="Subject"
                                />
                                <select value={String(s.grade)} onChange={e => update(i, 'grade', Number(e.target.value))}
                                    className="w-16 h-9 border border-stone-200 rounded-sm px-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                                    {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                                </select>
                                <select value={String(s.sitting)} onChange={e => update(i, 'sitting', Number(e.target.value))}
                                    className="w-16 h-9 border border-stone-200 rounded-sm px-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                                    <option value="1">1st</option>
                                    <option value="2">2nd</option>
                                </select>
                                <button onClick={() => remove(i)} disabled={subjects.length <= 5}
                                    className="flex items-center justify-center w-8 h-8 border border-stone-200 rounded-sm text-stone-400 hover:border-red-400 hover:text-red-600 disabled:opacity-30 transition-colors">
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className={`text-[11px] font-medium ${subjects.filter(s => s.subjectId).length >= 5 ? 'text-green-700' : 'text-amber-700'}`}>
                        {subjects.filter(s => s.subjectId).length} / {subjects.length} subjects filled
                    </div>
                </div>

                {/* Two sittings toggle */}
                <div className="flex items-center justify-between p-3 bg-stone-50 border border-stone-200 rounded-sm">
                    <div>
                        <div className="text-[13px] font-medium text-stone-900">Multiple Sittings</div>
                        <div className="text-[12px] text-stone-500 mt-0.5">Combine best grades from 1st and 2nd sitting</div>
                    </div>
                    <button
                        onClick={() => setTwoSittings(v => !v)}
                        className={`relative w-9 h-5 rounded-full transition-colors ${twoSittings ? 'bg-blue-600' : 'bg-stone-300'}`}
                    >
                        <span className={`absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-transform ${twoSittings ? 'translate-x-4' : ''}`} />
                    </button>
                </div>

                <div className="flex flex-col gap-1.5">
                    <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Admission Year</label>
                    <select value={year} onChange={e => setYear(e.target.value)}
                        className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                        <option value="">Select year</option>
                        {years?.map(y => <option key={y.id} value={y.id}>{y.year}{y.isActive ? ' (Current)' : ''}</option>)}
                    </select>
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
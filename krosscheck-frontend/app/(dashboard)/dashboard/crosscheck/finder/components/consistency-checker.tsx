'use client'

import { useState } from 'react'
import { Plus, Trash2, ChevronRight } from 'lucide-react'
// import { useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type { FinderResult } from '../page'
import { SubjectSearchSelect } from '@/components/crosscheck/subject-search-select'

const GRADES = [
  { value: 1, label: 'A1' }, { value: 2, label: 'B2' }, { value: 3, label: 'B3' },
  { value: 4, label: 'C4' }, { value: 5, label: 'C5' }, { value: 6, label: 'C6' },
  { value: 7, label: 'D7' }, { value: 8, label: 'E8' }, { value: 9, label: 'F9' },
]

interface Props {
  onResult: (r: FinderResult) => void
  onLoading: (v: boolean) => void
}

export function ConsistencyChecker({ onResult, onLoading }: Props) {
  const [jambSubjects, setJambSubjects] = useState([
    { subjectId: '' }, { subjectId: '' }, { subjectId: '' }, { subjectId: '' },
  ])
  const [olevelSubjects, setOlevelSubjects] = useState([
    { subjectId: '', grade: 6 }, { subjectId: '', grade: 6 }, { subjectId: '', grade: 6 },
    { subjectId: '', grade: 6 }, { subjectId: '', grade: 6 },
  ])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  // const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })

  function updateJamb(i: number, v: string) {
    const r = [...jambSubjects]; r[i] = { subjectId: v }; setJambSubjects(r)
  }
  function updateOlevel(i: number, k: 'subjectId' | 'grade', v: any) {
    const r = [...olevelSubjects]; r[i] = { ...r[i], [k]: v }; setOlevelSubjects(r)
  }
  function addOlevel() { setOlevelSubjects(s => [...s, { subjectId: '', grade: 6 }]) }
  function removeOlevel(i: number) { if (olevelSubjects.length > 5) setOlevelSubjects(s => s.filter((_, idx) => idx !== i)) }

  async function handleSubmit() {
    const validJamb = jambSubjects.filter(s => s.subjectId)
    const validOlevel = olevelSubjects.filter(s => s.subjectId)
    if (validJamb.length !== 4) { setError('Select exactly 4 JAMB subjects.'); return }
    if (validOlevel.length < 5) { setError("Add at least 5 O'Level subjects."); return }
    setError(null); setBusy(true); onLoading(true)
    try {
      const data = await crosscheckService.consistency.check({
        jambSubjects: validJamb.map(s => ({ subjectId: s.subjectId })),
        olevelResults: validOlevel.map(s => ({ subjectId: s.subjectId, grade: s.grade })),
      })
      onResult({ tab: 'consistency', data: [data] })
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
          <div className="text-[13px] font-medium text-stone-900">JAMB Subjects</div>
          <div className="text-[12px] text-stone-500 -mt-1">Select all 4 subjects you sat for.</div>
          <div className="flex flex-col gap-1.5">
            {jambSubjects.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-stone-400 min-w-[16px] text-right">{i + 1}</span>
                {/* <select value={s.subjectId} onChange={e => updateJamb(i, e.target.value)}
                  className="flex-1 h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                  <option value="">Subject</option>
                  {subjectsData?.items.map(sub => (
                    <option key={sub.id} value={sub.id}>{sub.name}</option>
                  ))}
                </select> */}
                <SubjectSearchSelect
                  value={s.subjectId}
                  onChange={(id) => updateJamb(i, id)}
                  placeholder="Subject"
                  showRequiredStar
                />
              </div>

            ))}
          </div>
        </div>

        {/* O'Level subjects */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-[13px] font-medium text-stone-900">O'Level Results</div>
              <div className="text-[12px] text-stone-500 mt-0.5">Credit pass = C6 or better (grades 1–6).</div>
            </div>
            <button onClick={addOlevel}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors">
              <Plus size={12} /> Add
            </button>
          </div>
          <div className="flex flex-col gap-1.5">
            {olevelSubjects.map((s, i) => (
              <div key={i} className="flex items-center gap-1.5">
                {/* <select value={s.subjectId} onChange={e => updateOlevel(i, 'subjectId', e.target.value)}
                  className="flex-1 h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                  <option value="">Subject</option>
                  {subjectsData?.items.map(sub => <option key={sub.id} value={sub.id}>{sub.name}</option>)}
                </select> */}
                <SubjectSearchSelect
                  value={s.subjectId}
                  onChange={(id) => updateOlevel(i, 'subjectId', id)}
                  placeholder="Subject"
                />
                <select value={String(s.grade)} onChange={e => updateOlevel(i, 'grade', Number(e.target.value))}
                  className="w-16 h-9 border border-stone-200 rounded-sm px-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none">
                  {GRADES.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
                <button onClick={() => removeOlevel(i)} disabled={olevelSubjects.length <= 5}
                  className="flex items-center justify-center w-8 h-8 border border-stone-200 rounded-sm text-stone-400 hover:border-red-400 hover:text-red-600 disabled:opacity-30 transition-colors">
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        </div>

        {error && (
          <div className="text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2.5">{error}</div>
        )}
      </div>

      <div className="shrink-0 flex justify-end px-5 py-3.5 border-t border-stone-200">
        <button onClick={handleSubmit} disabled={busy}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors cursor-pointer">
          {busy ? 'Checking…' : <>Check Consistency <ChevronRight size={14} /></>}
        </button>
      </div>
    </>
  )
}
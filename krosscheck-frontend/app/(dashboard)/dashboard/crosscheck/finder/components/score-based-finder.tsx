'use client'

import { useState } from 'react'
import { ChevronRight } from 'lucide-react'
import { useSchools, useAdmissionYears } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'
import type { FinderResult } from '../page'

interface Props {
  onResult: (r: FinderResult) => void
  onLoading: (v: boolean) => void
}

export function ScoreBasedFinder({ onResult, onLoading }: Props) {
  const [score, setScore]   = useState('')
  const [school, setSchool] = useState('')
  const [year, setYear]     = useState('')
  const [error, setError]   = useState<string | null>(null)
  const [busy, setBusy]     = useState(false)

  const { data: schools } = useSchools({ limit: 100 })
  const { data: years }   = useAdmissionYears()
  const activeYear        = years?.find(y => y.isActive)

  async function handleSubmit() {
    if (!score) { setError('Enter your JAMB score.'); return }
    const s = Number(score)
    if (isNaN(s) || s < 0 || s > 400) { setError('Score must be between 0 and 400.'); return }
    setError(null)
    setBusy(true)
    onLoading(true)
    try {
      const data = await crosscheckService.scoreBased.search({
        jambScore: s,
        schoolId: school || undefined,
        admissionYearId: year || activeYear?.id || '',
      })
      const flat = data.flatMap((g: any) => g.courses.map((c: any) => ({ ...c, groupLabel: g.schoolName ?? g.category })))
      const eligible = flat.filter((c: any) => c.eligible !== false).length
      onResult({ tab: 'score', data, meta: { score: s, total: flat.length, eligible } })
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Something went wrong.')
      onLoading(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
        <div className="flex flex-col gap-1.5">
          <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">JAMB Score *</label>
          <input
            type="number" min={0} max={400} placeholder="e.g. 250"
            value={score} onChange={e => setScore(e.target.value)}
            className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">School</label>
            <select
              value={school} onChange={e => setSchool(e.target.value)}
              className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
            >
              <option value="">All schools</option>
              {schools?.items.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-[11px] font-medium text-stone-500 uppercase tracking-wider">Admission Year</label>
            <select
              value={year} onChange={e => setYear(e.target.value)}
              className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors appearance-none cursor-pointer"
            >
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
        <button
          onClick={handleSubmit} disabled={busy}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[13px] font-medium rounded-sm transition-colors cursor-pointer"
        >
          {busy ? 'Searching…' : <>Find Courses <ChevronRight size={14} /></>}
        </button>
      </div>
    </>
  )
}
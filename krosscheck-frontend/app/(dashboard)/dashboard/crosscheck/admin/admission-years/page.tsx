'use client'

import { useState } from 'react'
import { Plus, Pencil, Check } from 'lucide-react'
import {
  useAdmissionYears, useGeneralCutoffs, useSchoolCategories,
  useCreateAdmissionYear, useActivateAdmissionYear, useUpsertGeneralCutoff,
} from '@/hooks/use-crosscheck'
import {
  SplitShell, RowList, Row, GhostBtn, EmptyState, ErrBox,
  Field, Inp, Sel, PrimaryBtn, OutlineBtn, StatGrid, ConfirmDialog,
} from '../ui'
import { toast } from 'sonner'

export default function AdmissionYearsPage() {
  const { data: years, loading }        = useAdmissionYears()
  const { data: categories }            = useSchoolCategories()
  const [selectedYear, setSelectedYear] = useState<any>(null)
  const { data: cutoffs, loading: cl }  = useGeneralCutoffs(selectedYear?.id ?? '')

  const createYear   = useCreateAdmissionYear()
  const activateYear = useActivateAdmissionYear()
  const upsertCutoff = useUpsertGeneralCutoff()

  const [addYearOpen, setAddYearOpen]   = useState(false)
  const [newYear, setNewYear]           = useState('')
  const [yearErr, setYearErr]           = useState<string | null>(null)

  const [cutoffCat, setCutoffCat]       = useState('')
  const [cutoffScore, setCutoffScore]   = useState('')
  const [cutoffErr, setCutoffErr]       = useState<string | null>(null)
  const [cutoffBusy, setCutoffBusy]     = useState(false)
  const [editCutoff, setEditCutoff]     = useState<any>(null)

  async function handleCreateYear() {
    const y = parseInt(newYear)
    if (isNaN(y) || y < 2000 || y > 2100) { setYearErr('Enter a valid year (2000–2100).'); return }
    try {
      await createYear.mutateAsync({ year: y })
      toast.success(`${y}/${y + 1} created`)
      setAddYearOpen(false); setNewYear(''); setYearErr(null)
    } catch (e: any) { setYearErr(e?.response?.data?.message ?? 'Failed') }
  }

  async function handleSaveCutoff() {
    const score = parseInt(cutoffScore)
    if (!cutoffCat || isNaN(score) || score < 0 || score > 400) {
      setCutoffErr('Select a category and enter a valid score (0–400).'); return
    }
    setCutoffBusy(true); setCutoffErr(null)
    try {
      await upsertCutoff.mutateAsync({
        admissionYearId: selectedYear.id,
        dto: { schoolCategoryId: cutoffCat, minScore: score },
      })
      toast.success('Cutoff saved')
      setCutoffCat(''); setCutoffScore(''); setEditCutoff(null)
    } catch (e: any) { setCutoffErr(e?.response?.data?.message ?? 'Failed') }
    finally { setCutoffBusy(false) }
  }

  function startEditCutoff(c: any) {
    setEditCutoff(c)
    setCutoffCat(c.schoolCategoryId)
    setCutoffScore(String(c.minScore))
  }

  return (
    <SplitShell
      title="Admission Years"
      sub="Manage academic cycles and JAMB general cutoffs."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'Admission Years' }]}
      headerActions={
        <button
          onClick={() => setAddYearOpen(true)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] font-medium text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <Plus size={12} /> Add Year
        </button>
      }
      left={
        loading
          ? <div className="p-4 text-[12px] text-stone-400">Loading…</div>
          : !years?.length
          ? <EmptyState icon="📅" message="No admission years yet." action={
              <button onClick={() => setAddYearOpen(true)} className="text-[12px] text-blue-600 hover:underline">
                Create the first year
              </button>
            } />
          : <RowList>
              {years.map(y => (
                <Row
                  key={y.id}
                  onClick={() => setSelectedYear(y)}
                  selected={selectedYear?.id === y.id}
                >
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-stone-900">{y.year}/{y.year + 1}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {y.isActive ? 'Currently active' : 'Inactive'}
                    </div>
                  </div>
                  {y.isActive
                    ? <span className="text-[11px] px-2 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded-sm">Active</span>
                    : <button
                        onClick={e => { e.stopPropagation(); activateYear.mutateAsync(y.id).then(() => toast.success('Year activated')) }}
                        className="text-[11px] px-2 py-0.5 border border-stone-200 rounded-sm text-stone-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
                      >
                        Set active
                      </button>
                  }
                </Row>
              ))}
            </RowList>
      }
      rightHeader={
        selectedYear
          ? <>
              <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">
                General Cutoffs — {selectedYear.year}/{selectedYear.year + 1}
              </span>
              {selectedYear.isActive && (
                <span className="text-[11px] px-2 py-0.5 bg-green-50 text-green-700 border border-green-200 rounded-sm">Active year</span>
              )}
            </>
          : <span className="text-[12px] font-semibold uppercase tracking-widest text-stone-500">General Cutoffs</span>
      }
      right={
        !selectedYear
          ? <EmptyState icon="←" message="Select an admission year to manage its cutoffs." />
          : <div className="flex flex-col gap-5">

              {/* Set cutoff form */}
              <div className="bg-white border border-stone-200 rounded-sm p-4 flex flex-col gap-3">
                <div className="text-[12px] font-semibold uppercase tracking-widest text-stone-400">
                  {editCutoff ? 'Edit cutoff' : 'Set cutoff'}
                </div>
                <ErrBox msg={cutoffErr} />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="School category" required>
                    <Sel value={cutoffCat} onChange={setCutoffCat} placeholder="Select…">
                      {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </Sel>
                  </Field>
                  <Field label="Min JAMB score" required>
                    <Inp
                      type="number" min={0} max={400} placeholder="e.g. 200"
                      value={cutoffScore} onChange={e => setCutoffScore(e.target.value)}
                    />
                  </Field>
                </div>
                <div className="flex justify-end gap-2">
                  {editCutoff && (
                    <OutlineBtn onClick={() => { setEditCutoff(null); setCutoffCat(''); setCutoffScore('') }}>
                      Cancel
                    </OutlineBtn>
                  )}
                  <PrimaryBtn onClick={handleSaveCutoff} disabled={cutoffBusy}>
                    {cutoffBusy ? 'Saving…' : editCutoff ? 'Update cutoff' : 'Save cutoff'}
                  </PrimaryBtn>
                </div>
              </div>

              {/* Cutoffs list */}
              {cl
                ? <div className="text-[12px] text-stone-400">Loading…</div>
                : !cutoffs?.length
                ? <EmptyState icon="◎" message={`No cutoffs set for ${selectedYear.year}/${selectedYear.year + 1}.`} />
                : <>
                    <StatGrid cells={[
                      { label: 'Cutoffs set', val: cutoffs.length },
                      { label: 'Avg min score', val: Math.round(cutoffs.reduce((a, c) => a + c.minScore, 0) / cutoffs.length) },
                      { label: 'Highest', val: Math.max(...cutoffs.map(c => c.minScore)), color: 'text-green-700' },
                      { label: 'Lowest',  val: Math.min(...cutoffs.map(c => c.minScore)), color: 'text-amber-700' },
                    ]} />
                    <div className="bg-white border border-stone-200 rounded-sm overflow-hidden divide-y divide-stone-100">
                      {cutoffs.map(c => (
                        <div key={c.id} className="flex items-center justify-between px-4 py-3">
                          <div>
                            <div className="text-[13px] font-medium text-stone-900">{c.category?.name ?? 'Unknown'}</div>
                            <div className="text-[11px] text-stone-500 font-mono">{c.category?.code}</div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <div className="text-[18px] font-medium text-stone-900 tabular-nums">{c.minScore}</div>
                              <div className="text-[10px] text-stone-400">min score</div>
                            </div>
                            <GhostBtn onClick={() => startEditCutoff(c)}>
                              <Pencil size={12} />
                            </GhostBtn>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
              }
            </div>
      }
    />
  )
}
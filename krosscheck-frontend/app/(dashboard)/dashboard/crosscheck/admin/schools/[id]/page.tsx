'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { Plus, Pencil, Trash2, ShieldAlert, ArrowLeft } from 'lucide-react'
import {
  useSchool, useSchoolCourseCutoffs, useSchoolSubjectOverrides,
  useAdmissionYears, useCourses, useSubjects,
  useUpsertSchoolCourseCutoff, useUpsertSubjectOverride, useDeleteSubjectOverride,
} from '@/hooks/use-crosscheck'
import {
  AdminShell, RowList, Row, GhostBtn, EmptyState, StatGrid,
  Field, Inp, Sel, PrimaryBtn, OutlineBtn, ErrBox, OkBox,
  StatusPill, SlideOver, ConfirmDialog,
} from '../../ui'
import { toast } from 'sonner'

const TABS = [
  { id: 'cutoffs',   label: 'Course Cutoffs' },
  { id: 'overrides', label: 'Subject Overrides' },
]

// ── Cutoffs tab ───────────────────────────────────────────────
// In your school detail page, update the CutoffsTab component

function CutoffsTab({ schoolId }: { schoolId: string }) {
  const { data: years, loading: yl } = useAdmissionYears()
  const { data: courses, loading: cl } = useCourses({ status: 'active', limit: 100 })
  const upsertCutoff = useUpsertSchoolCourseCutoff()

  const activeYear = years?.find(y => y.isActive)
  const [yearId, setYearId] = useState<string>('')

  useEffect(() => {
    if (!yl && years?.length && !yearId) {
      setYearId(activeYear?.id ?? years[0]?.id ?? '')
    }
  }, [years, yl])

  const { data: cutoffs, loading: cutoffsL, refetch } = useSchoolCourseCutoffs(schoolId, yearId)

  // Type assertion to fix TypeScript errors
  const typedCutoffs = (cutoffs as any[]) || []

  const [slideOpen, setSlideOpen] = useState(false)
  const [cutoffForm, setCutoffForm] = useState({ courseId: '', admissionYearId: '', cutoffScore: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSave() {
    const score = parseInt(cutoffForm.cutoffScore)
    if (!cutoffForm.courseId || !cutoffForm.admissionYearId || isNaN(score) || score < 0 || score > 400) {
      setErr('All fields required. Score must be 0–400.'); return
    }
    setBusy(true); setErr(null)
    try {
      await upsertCutoff.mutateAsync({
        schoolId,
        dto: { courseId: cutoffForm.courseId, admissionYearId: cutoffForm.admissionYearId, cutoffScore: score },
      })
      toast.success('Cutoff saved')
      setSlideOpen(false)
      setCutoffForm({ courseId: '', admissionYearId: '', cutoffScore: '' })
      refetch()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed') }
    finally { setBusy(false) }
  }

  const avg = typedCutoffs.length
    ? Math.round(typedCutoffs.reduce((a: any, c: any) => a + c.cutoffScore, 0) / typedCutoffs.length)
    : 0

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <label className="text-[11px] text-stone-500">Year:</label>
          <select
            value={yearId} onChange={e => setYearId(e.target.value)}
            disabled={yl}
            className="h-8 border border-stone-200 rounded-sm px-2 text-[12px] text-stone-900 bg-white outline-none appearance-none"
          >
            {years?.map(y => (
              <option key={y.id} value={y.id}>{y.year}/{y.year + 1}{y.isActive ? ' (Active)' : ''}</option>
            ))}
          </select>
        </div>
        <button
          onClick={() => {
            setCutoffForm({ courseId: '', admissionYearId: yearId || activeYear?.id || '', cutoffScore: '' })
            setSlideOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
        >
          <Plus size={12} /> Set Cutoff
        </button>
      </div>

      {cutoffsL
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !typedCutoffs?.length
        ? <EmptyState icon="◎" message="No cutoffs set for this school yet." />
        : <>
            <StatGrid cells={[
              { label: 'Cutoffs set', val: typedCutoffs.length },
              { label: 'Average',     val: avg },
              { label: 'Highest',     val: Math.max(...typedCutoffs.map((c: any) => c.cutoffScore)), color: 'text-green-700' },
              { label: 'Lowest',      val: Math.min(...typedCutoffs.map((c: any) => c.cutoffScore)), color: 'text-amber-700' },
            ]} />
            <RowList>
              {typedCutoffs.map((c: any) => (
                <Row key={c.id}>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-stone-900">{c.course?.name ?? c.courseName ?? 'Unknown Course'}</div>
                    <div className="text-[11px] text-stone-500 mt-0.5">
                      {c.year?.year ?? c.admissionYear ? `${c.year?.year || c.admissionYear}/${(c.year?.year || c.admissionYear) + 1}` : 'Unknown Year'}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <div className="text-[18px] font-medium text-stone-900 tabular-nums">{c.cutoffScore}</div>
                      <div className="text-[10px] text-stone-400">cutoff</div>
                    </div>
                    <GhostBtn onClick={() => {
                      setCutoffForm({ 
                        courseId: c.courseId, 
                        admissionYearId: c.admissionYearId, 
                        cutoffScore: String(c.cutoffScore) 
                      })
                      setSlideOpen(true)
                    }}>
                      <Pencil size={12} />
                    </GhostBtn>
                  </div>
                </Row>
              ))}
            </RowList>
          </>
      }

      {/* SlideOver remains the same */}
      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="Set course cutoff" sub="Override the default cutoff for a specific course and year.">
        <ErrBox msg={err} />
        <Field label="Course" required>
          <Sel value={cutoffForm.courseId} onChange={v => setCutoffForm(f => ({ ...f, courseId: v }))} placeholder="Select course…" disabled={cl}>
            {courses?.items.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Sel>
        </Field>
        <Field label="Admission year" required>
          <Sel value={cutoffForm.admissionYearId} onChange={v => setCutoffForm(f => ({ ...f, admissionYearId: v }))} placeholder="Select year…" disabled={yl}>
            {years?.map(y => <option key={y.id} value={y.id}>{y.year}/{y.year + 1}</option>)}
          </Sel>
        </Field>
        <Field label="Cutoff score (0–400)" required>
          <Inp
            type="number" min={0} max={400} placeholder="e.g. 250"
            value={cutoffForm.cutoffScore}
            onChange={e => setCutoffForm(f => ({ ...f, cutoffScore: e.target.value }))}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <OutlineBtn onClick={() => setSlideOpen(false)} disabled={busy}>Cancel</OutlineBtn>
          <PrimaryBtn onClick={handleSave} disabled={busy}>{busy ? 'Saving…' : 'Save cutoff'}</PrimaryBtn>
        </div>
      </SlideOver>
    </div>
  )
}

// ── Overrides tab ─────────────────────────────────────────────
function OverridesTab({ schoolId }: { schoolId: string }) {
  const { data: courses, loading: cl }  = useCourses({ status: 'active', limit: 100 })
  const { data: subjects }              = useSubjects({ status: 'active', limit: 100 })
  const upsertOverride  = useUpsertSubjectOverride()
  const removeOverride  = useDeleteSubjectOverride()

  const [courseId, setCourseId]   = useState('')
  const { data: overrides, loading: ol, refetch } = useSchoolSubjectOverrides(schoolId, courseId)

  const [slideOpen, setSlideOpen] = useState(false)
  const [delTarget, setDelTarget] = useState<string | null>(null)
  const [delBusy,   setDelBusy]   = useState(false)
  const [overrideForm, setOverrideForm] = useState({ subjectId: '', ruleType: 'required' as 'required' | 'forbidden', note: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSave() {
    if (!overrideForm.subjectId || !courseId) { setErr('Select a course and subject.'); return }
    setBusy(true); setErr(null)
    try {
      await upsertOverride.mutateAsync({
        schoolId, courseId,
        dto: { subjectId: overrideForm.subjectId, ruleType: overrideForm.ruleType, note: overrideForm.note || undefined },
      })
      toast.success('Override saved')
      setSlideOpen(false)
      setOverrideForm({ subjectId: '', ruleType: 'required', note: '' })
      refetch()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed') }
    finally { setBusy(false) }
  }

  async function handleDelete() {
    if (!delTarget) return
    setDelBusy(true)
    try {
      await removeOverride.mutateAsync({ schoolId, overrideId: delTarget })
      toast.success('Override removed'); setDelTarget(null); refetch()
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Failed to remove') }
    finally { setDelBusy(false) }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Course selector + add */}
      <div className="flex items-center gap-2 flex-wrap">
        <select
          value={courseId} onChange={e => setCourseId(e.target.value)}
          disabled={cl}
          className="flex-1 min-w-[180px] h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none"
        >
          <option value="">{cl ? 'Loading…' : 'Select a course…'}</option>
          {courses?.items.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <button
          disabled={!courseId}
          onClick={() => { setOverrideForm({ subjectId: '', ruleType: 'required', note: '' }); setSlideOpen(true) }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white text-[12px] font-medium rounded-sm transition-colors"
        >
          <Plus size={12} /> Add Override
        </button>
      </div>

      {!courseId
        ? <EmptyState icon="←" message="Select a course to view and manage subject overrides." />
        : ol
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !overrides?.length
        ? <EmptyState icon="✓" message="No overrides for this course at this school." />
        : <RowList>
            {overrides.map(o => (
              <Row key={o.id}>
                <ShieldAlert
                  size={14}
                  className={`shrink-0 ${o.ruleType === 'required' ? 'text-blue-500' : 'text-red-500'}`}
                />
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] font-medium text-stone-900">{o.subject?.name ?? 'Unknown Subject'}</div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-[11px] px-1.5 py-0.5 rounded-sm border font-medium capitalize ${
                      o.ruleType === 'required'
                        ? 'bg-blue-50 text-blue-700 border-blue-200'
                        : 'bg-red-50 text-red-700 border-red-200'
                    }`}>
                      {o.ruleType}
                    </span>
                    {o.note && <span className="text-[11px] text-stone-400">{o.note}</span>}
                  </div>
                </div>
                <GhostBtn onClick={() => setDelTarget(o.id)} danger>
                  <Trash2 size={12} />
                </GhostBtn>
              </Row>
            ))}
          </RowList>
      }

      <SlideOver open={slideOpen} onClose={() => setSlideOpen(false)} title="Add subject override" sub="Require or forbid a JAMB subject for this school and course.">
        <ErrBox msg={err} />
        <Field label="Subject" required>
          <Sel value={overrideForm.subjectId} onChange={v => setOverrideForm(f => ({ ...f, subjectId: v }))} placeholder="Select subject…">
            {subjects?.items.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Sel>
        </Field>
        <Field label="Rule type" required>
          <Sel value={overrideForm.ruleType} onChange={v => setOverrideForm(f => ({ ...f, ruleType: v as any }))}>
            <option value="required">Required — student must have this subject</option>
            <option value="forbidden">Forbidden — student must NOT have this subject</option>
          </Sel>
        </Field>
        <Field label="Note">
          <textarea
            value={overrideForm.note}
            onChange={e => setOverrideForm(f => ({ ...f, note: e.target.value }))}
            placeholder="Reason for this override…"
            rows={2}
            className="border border-stone-200 rounded-sm px-2.5 py-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full resize-none"
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <OutlineBtn onClick={() => setSlideOpen(false)} disabled={busy}>Cancel</OutlineBtn>
          <PrimaryBtn onClick={handleSave} disabled={busy}>{busy ? 'Saving…' : 'Save override'}</PrimaryBtn>
        </div>
      </SlideOver>

      <ConfirmDialog
        open={!!delTarget} onClose={() => setDelTarget(null)} onConfirm={handleDelete}
        title="Remove override?" danger busy={delBusy}
        message="Are you sure you want to remove this subject override?"
      />
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────
export default function SchoolDetailPage() {
  const params   = useParams()
  const schoolId = params.id as string
  const [tab, setTab] = useState<'cutoffs' | 'overrides'>('cutoffs')

  const { data: school, loading } = useSchool(schoolId)

  if (loading) return (
    <AdminShell title="School" breadcrumbs={[
      { label: 'Admin', href: '/dashboard/crosscheck/admin' },
      { label: 'Schools', href: '/dashboard/crosscheck/admin/schools' },
      { label: '…' },
    ]}>
      <div className="text-[12px] text-stone-400">Loading…</div>
    </AdminShell>
  )

  if (!school) return (
    <AdminShell title="School not found" breadcrumbs={[
      { label: 'Admin', href: '/dashboard/crosscheck/admin' },
      { label: 'Schools', href: '/dashboard/crosscheck/admin/schools' },
    ]}>
      <EmptyState icon="✕" message="School not found." action={
        <Link href="/dashboard/crosscheck/admin/schools" className="text-[12px] text-blue-600 hover:underline">
          ← Back to schools
        </Link>
      } />
    </AdminShell>
  )

  return (
    <AdminShell
      title={school.name}
      sub={`${school.category?.name ?? 'Unknown'} · ${school.ownership}`}
      breadcrumbs={[
        { label: 'Admin',   href: '/dashboard/crosscheck/admin' },
        { label: 'Schools', href: '/dashboard/crosscheck/admin/schools' },
        { label: school.name },
      ]}
      actions={<StatusPill active={school.status} />}
    >
      {/* Stats */}
      <StatGrid cells={[
        { label: 'Courses with cutoffs', val: school._count?.cutoffs  ?? 0 },
        { label: 'Total courses',        val: school._count?.courses  ?? 0 },
        { label: 'Status',               val: school.status ? 'Active' : 'Inactive',
          color: school.status ? 'text-green-700' : 'text-stone-500' },
      ]} />

      {/* Tabs */}
      <div className="flex border-b border-stone-200">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={[
              'px-4 py-2.5 text-[12px] font-medium border-b-2 transition-colors',
              tab === t.id
                ? 'text-blue-600 border-blue-600'
                : 'text-stone-500 border-transparent hover:text-stone-900',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {tab === 'cutoffs'   && <CutoffsTab   schoolId={schoolId} />}
      {tab === 'overrides' && <OverridesTab schoolId={schoolId} />}
    </AdminShell>
  )
}
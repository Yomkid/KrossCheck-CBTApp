// app/dashboard/crosscheck/admin/courses/[id]/page.tsx

'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { 
  ArrowLeft, Plus, Trash2, Save, Target,
  GraduationCap, TrendingUp, Info, Loader2,
  X, AlertCircle
} from 'lucide-react'
import { useCourse, useCourseOlevelRequirements, useCourseJambSubjects, useCourseCutoff, useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService } from '@/lib/services/crosscheck.service'

const GRADE_MAP: Record<number, string> = { 
  1: 'A1', 2: 'B2', 3: 'B3', 4: 'C4', 5: 'C5', 6: 'C6', 
  7: 'D7', 8: 'E8', 9: 'F9' 
}

const GRADE_OPTIONS = Object.entries(GRADE_MAP).map(([value, label]) => ({ value: Number(value), label }))

// ── O'Level Requirements Tab ──────────────────────────────────
function OlevelTab({ courseId }: { courseId: string }) {
  const { data: reqs, loading: reqsLoading, refetch } = useCourseOlevelRequirements(courseId)
  const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
  const subjects = subjectsData?.items ?? []

  const [rows, setRows] = useState<{ subjectId: string; minGrade: number; isCompulsory: boolean; groupKey: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (reqs) {
      setRows(reqs.map(r => ({
        subjectId: r.subjectId,
        minGrade: r.minGrade,
        isCompulsory: r.isCompulsory,
        groupKey: r.groupKey ?? '',
      })))
    }
  }, [reqs])

  function addRow() {
    setRows(r => [...r, { subjectId: '', minGrade: 6, isCompulsory: false, groupKey: '' }])
    setError(null)
  }

  function removeRow(i: number) {
    setRows(r => r.filter((_, idx) => idx !== i))
    setError(null)
  }

  function updateRow(i: number, key: string, value: any) {
    setRows(prev => prev.map((row, idx) => idx === i ? { ...row, [key]: value } : row))
    setError(null)
  }

  async function handleSave() {
    const rowsWithMissingSubject = rows.filter(r => !r.subjectId)
    if (rowsWithMissingSubject.length > 0) {
      setError(`Please select a subject for all rows. ${rowsWithMissingSubject.length} row(s) missing subject.`)
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      const payload = rows.map(r => ({
        subjectId: r.subjectId,
        minGrade: r.minGrade,
        isCompulsory: r.isCompulsory,
        groupKey: r.groupKey || undefined,
      }))
      await crosscheckService.courses.updateOlevelRequirements(courseId, payload)
      setSuccess(true)
      await refetch()
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save requirements.')
    } finally {
      setSaving(false)
    }
  }

  if (reqsLoading) {
    return (
      <div className="space-y-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-12 bg-stone-100 rounded-sm animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-[12px] text-stone-500">
          Set minimum O'Level grades required for this course.
        </div>
        <button
          onClick={addRow}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
        >
          <Plus size={12} /> Add Subject
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2">
          <AlertCircle size={14} className="text-red-500" />
          {error}
        </div>
      )}
      {success && (
        <div className="text-[12px] text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
          ✓ Requirements saved successfully.
        </div>
      )}

      {rows.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-stone-200 rounded-sm">
          <GraduationCap size={28} className="text-stone-300 mx-auto mb-2" />
          <p className="text-[13px] text-stone-500">No requirements set yet</p>
          <p className="text-[11px] text-stone-400 mt-1">Click "Add Subject" to start</p>
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-sm p-2.5">
              <div className="col-span-5">
                <select
                  value={row.subjectId}
                  onChange={(e) => updateRow(i, 'subjectId', e.target.value)}
                  className={`w-full h-9 border ${!row.subjectId ? 'border-red-300' : 'border-stone-200'} rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors`}
                >
                  <option value="">Select subject</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isGlobalCompulsory ? '★' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <select
                  value={row.minGrade}
                  onChange={(e) => updateRow(i, 'minGrade', Number(e.target.value))}
                  className="w-full h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                >
                  {GRADE_OPTIONS.map(g => (
                    <option key={g.value} value={g.value}>{g.label}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.isCompulsory}
                    onChange={(e) => updateRow(i, 'isCompulsory', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 bg-stone-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all"></div>
                  <span className="ml-2 text-[11px] text-stone-500">Required</span>
                </label>
              </div>
              <div className="col-span-2">
                <input
                  type="text"
                  placeholder="Group key"
                  value={row.groupKey}
                  onChange={(e) => updateRow(i, 'groupKey', e.target.value)}
                  className="w-full h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div className="col-span-1 flex justify-end">
                <button
                  onClick={() => removeRow(i)}
                  className="w-7 h-7 flex items-center justify-center text-stone-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {rows.length > 0 && (
        <div className="flex items-center justify-between pt-2">
          <div className="flex items-center gap-1.5 text-[11px] text-stone-400">
            <Info size={12} />
            <span>Group key: use same key for "any N from group" requirements</span>
          </div>
          <button
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[12px] font-medium rounded-sm transition-colors"
          >
            {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
            {saving ? 'Saving...' : 'Save Requirements'}
          </button>
        </div>
      )}
    </div>
  )
}

// ── JAMB Subjects Tab ─────────────────────────────────────────
function JambTab({ courseId }: { courseId: string }) {
  const { data: jambSubjs, loading, refetch } = useCourseJambSubjects(courseId)
  const { data: subjectsData } = useSubjects({ status: 'active', limit: 100 })
  const subjects = subjectsData?.items ?? []

  const [rows, setRows] = useState<{ subjectId: string; isCompulsory: boolean; groupKey: string }[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (jambSubjs) {
      setRows(jambSubjs.map(r => ({
        subjectId: r.subjectId,
        isCompulsory: r.isCompulsory,
        groupKey: r.groupKey ?? '',
      })))
    }
  }, [jambSubjs])

  function addRow() {
    if (rows.length >= 4) return
    setRows(r => [...r, { subjectId: '', isCompulsory: false, groupKey: '' }])
  }

  function removeRow(i: number) {
    setRows(r => r.filter((_, idx) => idx !== i))
  }

  function updateRow(i: number, key: string, value: any) {
    setRows(r => r.map((row, idx) => idx === i ? { ...row, [key]: value } : row))
  }

  async function handleSave() {
    if (rows.length !== 4) {
      setError('Exactly 4 JAMB subjects required.')
      return
    }
    const invalid = rows.find(r => !r.subjectId)
    if (invalid) {
      setError('All 4 subjects must be selected.')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      await crosscheckService.courses.updateJambSubjects(courseId, rows.map((r, idx) => ({
        subjectId: r.subjectId,
        isCompulsory: r.isCompulsory,
        groupKey: r.groupKey || undefined,
        order: idx,
      })))
      setSuccess(true)
      await refetch()
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save JAMB subjects.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="space-y-2">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-12 bg-stone-100 rounded-sm animate-pulse" />
        ))}
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="text-[12px] text-stone-500">
          Select exactly 4 JAMB subjects. English must be included.
        </div>
        <button
          onClick={addRow}
          disabled={rows.length >= 4}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-600 hover:border-blue-500 hover:text-blue-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <Plus size={12} /> Add Subject
        </button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2">
          <AlertCircle size={14} className="text-red-500" />
          {error}
        </div>
      )}
      {success && (
        <div className="text-[12px] text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
          ✓ JAMB subjects saved successfully.
        </div>
      )}

      {rows.length === 0 ? (
        <div className="text-center py-12 border-2 border-dashed border-stone-200 rounded-sm">
          <Target size={28} className="text-stone-300 mx-auto mb-2" />
          <p className="text-[13px] text-stone-500">No JAMB subjects set</p>
          <p className="text-[11px] text-stone-400 mt-1">Add up to 4 subjects</p>
        </div>
      ) : (
        <div className="space-y-2">
          {rows.map((row, i) => (
            <div key={i} className="grid grid-cols-12 gap-2 items-center bg-white border border-stone-200 rounded-sm p-2.5">
              <div className="col-span-1 text-center">
                <span className="text-[11px] font-mono font-bold text-stone-400">{i + 1}</span>
              </div>
              <div className="col-span-5">
                <select
                  value={row.subjectId}
                  onChange={(e) => updateRow(i, 'subjectId', e.target.value)}
                  className="w-full h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                >
                  <option value="">Select subject</option>
                  {subjects.map(s => (
                    <option key={s.id} value={s.id}>
                      {s.name} {s.isGlobalCompulsory ? '★' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-2 flex items-center gap-2">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={row.isCompulsory}
                    onChange={(e) => updateRow(i, 'isCompulsory', e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-8 h-4 bg-stone-300 rounded-full peer peer-checked:bg-blue-600 peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-3 after:w-3 after:transition-all"></div>
                  <span className="ml-2 text-[11px] text-stone-500">Required</span>
                </label>
              </div>
              <div className="col-span-3">
                <input
                  type="text"
                  placeholder="Group key"
                  value={row.groupKey}
                  onChange={(e) => updateRow(i, 'groupKey', e.target.value)}
                  className="w-full h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
                />
              </div>
              <div className="col-span-1 flex justify-end">
                <button
                  onClick={() => removeRow(i)}
                  className="w-7 h-7 flex items-center justify-center text-stone-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <div className="flex items-center gap-1.5">
          <div className={`text-[12px] font-medium ${rows.length === 4 ? 'text-green-700' : 'text-amber-700'}`}>
            {rows.length} / 4 subjects
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || rows.length !== 4}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[12px] font-medium rounded-sm transition-colors"
        >
          {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
          {saving ? 'Saving...' : 'Save JAMB Subjects'}
        </button>
      </div>
    </div>
  )
}

// ── Cutoff Tab ────────────────────────────────────────────────
function CutoffTab({ courseId }: { courseId: string }) {
  const { data: cutoff, loading, refetch } = useCourseCutoff(courseId)
  const [score, setScore] = useState<number | ''>('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (cutoff?.recommendedScore !== undefined) setScore(cutoff.recommendedScore)
  }, [cutoff])

  async function handleSave() {
    if (score === '' || Number(score) < 0 || Number(score) > 400) {
      setError('Score must be between 0 and 400.')
      return
    }

    setSaving(true)
    setError(null)
    setSuccess(false)

    try {
      await crosscheckService.courses.updateCutoff(courseId, Number(score))
      setSuccess(true)
      await refetch()
      setTimeout(() => setSuccess(false), 3000)
    } catch (e: any) {
      setError(e?.response?.data?.message || 'Failed to save cutoff.')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="h-32 bg-stone-100 rounded-sm animate-pulse" />
  }

  return (
    <div className="space-y-4 max-w-sm">
      <div className="text-[12px] text-stone-500">
        Recommended JAMB score for this course. Used when no school-specific cutoff exists.
      </div>

      {error && (
        <div className="flex items-center gap-2 text-[12px] text-red-700 bg-red-50 border border-red-200 rounded-sm px-3 py-2">
          <AlertCircle size={14} className="text-red-500" />
          {error}
        </div>
      )}
      {success && (
        <div className="text-[12px] text-green-700 bg-green-50 border border-green-200 rounded-sm px-3 py-2">
          ✓ Cutoff score saved successfully.
        </div>
      )}

      <div className="space-y-1.5">
        <label className="text-[12px] font-medium text-stone-700">Recommended JAMB Score</label>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            max={400}
            value={score}
            onChange={(e) => setScore(e.target.value === '' ? '' : Number(e.target.value))}
            placeholder="e.g. 260"
            className="w-32 h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors"
          />
          <span className="text-[13px] text-stone-500">/ 400</span>
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving || score === ''}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-[12px] font-medium rounded-sm transition-colors"
      >
        {saving ? <Loader2 size={12} className="animate-spin" /> : <Save size={12} />}
        {saving ? 'Saving...' : 'Save Cutoff'}
      </button>

      {cutoff && (
        <p className="text-[11px] text-stone-400 pt-2">
          Last updated: {new Date(cutoff.updatedAt).toLocaleDateString()}
        </p>
      )}
    </div>
  )
}

// ── Main Page ─────────────────────────────────────────────────
export default function CourseDetailPage() {
  const params = useParams()
  const courseId = params.id as string
  const { data: course, loading } = useCourse(courseId)
  const [activeTab, setActiveTab] = useState<'olevel' | 'jamb' | 'cutoff'>('olevel')

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="h-5 w-24 bg-stone-100 rounded-sm animate-pulse mb-6" />
          <div className="h-7 w-48 bg-stone-100 rounded-sm animate-pulse mb-2" />
          <div className="h-4 w-32 bg-stone-100 rounded-sm animate-pulse mb-6" />
          <div className="bg-white border border-stone-200 rounded-sm p-6">
            <div className="flex gap-2 mb-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="h-9 w-28 bg-stone-100 rounded-sm animate-pulse" />
              ))}
            </div>
            <div className="h-64 bg-stone-100 rounded-sm animate-pulse" />
          </div>
        </div>
      </div>
    )
  }

  if (!course) {
    return (
      <div className="min-h-screen bg-stone-50 py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <div className="bg-white border border-stone-200 rounded-sm p-8 text-center">
            <p className="text-[13px] text-stone-500 mb-4">Course not found.</p>
            <Link
              href="/dashboard/crosscheck/admin/courses"
              className="text-[12px] text-blue-600 hover:underline"
            >
              ← Back to courses
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const tabs = [
    { id: 'olevel' as const, label: 'O\'Level Requirements', icon: GraduationCap },
    { id: 'jamb' as const, label: 'JAMB Subjects', icon: Target },
    { id: 'cutoff' as const, label: 'Cutoff Score', icon: TrendingUp },
  ]

  return (
    <div className="min-h-screen bg-stone-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        {/* Breadcrumb */}
        <Link
          href="/dashboard/crosscheck/admin/courses"
          className="inline-flex items-center gap-1.5 text-[12px] text-stone-500 hover:text-stone-700 mb-5 transition-colors"
        >
          <ArrowLeft size={12} />
          Back to Courses
        </Link>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <h1 className="text-[20px] font-semibold text-stone-900">{course.name}</h1>
            <span className="text-[10px] px-2 py-0.5 bg-stone-100 text-stone-500 rounded-sm">
              {course.category}
            </span>
            {!course.status && (
              <span className="text-[10px] px-2 py-0.5 bg-amber-50 text-amber-600 border border-amber-200 rounded-sm">
                Inactive
              </span>
            )}
          </div>
          {course.description && (
            <p className="text-[12px] text-stone-500">{course.description}</p>
          )}
        </div>

        {/* Tabs */}
        <div className="bg-white border border-stone-200 rounded-sm">
          {/* Tab Bar */}
          <div className="flex border-b border-stone-200 px-4">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-1.5 px-4 py-2.5 text-[12px] font-medium border-b-2 transition-all
                  ${activeTab === tab.id 
                    ? 'text-blue-600 border-blue-600' 
                    : 'text-stone-500 border-transparent hover:text-stone-700'
                  }
                `}
              >
                <tab.icon size={14} />
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tab Content */}
          <div className="p-5">
            {activeTab === 'olevel' && <OlevelTab courseId={courseId} />}
            {activeTab === 'jamb' && <JambTab courseId={courseId} />}
            {activeTab === 'cutoff' && <CutoffTab courseId={courseId} />}
          </div>
        </div>
      </div>
    </div>
  )
}
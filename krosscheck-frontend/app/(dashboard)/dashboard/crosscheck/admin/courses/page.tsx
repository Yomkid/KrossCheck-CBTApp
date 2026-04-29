'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Trash2, RefreshCw, ChevronRight } from 'lucide-react'
import { useCourses } from '@/hooks/use-crosscheck'
import { crosscheckService, type CrosscheckCourse } from '@/lib/services/crosscheck.service'
import {
  AdminShell, AdminTable, TD, SearchBox, SlideOver, ConfirmDialog,
  Field, Inp, Sel, Toggle, PrimaryBtn, OutlineBtn, ErrBox,
  StatusPill, ConfigDot, GhostBtn, EmptyState, Pagination,
} from '../ui'
import { toast } from 'sonner'

const CATEGORIES = [
  'Science', 'Engineering', 'Medicine', 'Arts', 'Social Sciences',
  'Law', 'Education', 'Agriculture', 'Business', 'Pharmacy', 'Technology', 'Others',
]

function CourseForm({ course, onSaved, onClose }: {
  course: CrosscheckCourse | null
  onSaved: () => void
  onClose: () => void
}) {
  const [name,     setName]     = useState(course?.name ?? '')
  const [category, setCategory] = useState(course?.category ?? '')
  const [desc,     setDesc]     = useState(course?.description ?? '')
  const [active,   setActive]   = useState(course?.status ?? true)
  const [busy,     setBusy]     = useState(false)
  const [err,      setErr]      = useState<string | null>(null)

  async function handleSave() {
    if (!name.trim() || !category) { setErr('Name and category are required.'); return }
    setBusy(true); setErr(null)
    try {
      if (course) {
        await crosscheckService.courses.update(course.id, { name, category, description: desc, status: active })
      } else {
        await crosscheckService.courses.create({ name, category, description: desc, status: active })
      }
      toast.success(course ? 'Course updated' : 'Course added')
      onSaved(); onClose()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed') }
    finally { setBusy(false) }
  }

  return (
    <>
      <ErrBox msg={err} />
      <Field label="Course name" required>
        <Inp value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Medicine & Surgery" />
      </Field>
      <Field label="Category" required>
        <Sel value={category} onChange={setCategory} placeholder="Select category…">
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </Sel>
      </Field>
      <Field label="Description">
        <textarea
          value={desc} onChange={e => setDesc(e.target.value)}
          placeholder="Brief description…" rows={2}
          className="border border-stone-200 rounded-sm px-2.5 py-2 text-[13px] text-stone-900 bg-white outline-none focus:border-blue-500 transition-colors w-full resize-none"
        />
      </Field>
      <Toggle checked={active} onChange={setActive} label="Active" sub="Inactive courses won't appear in checks" />
      <div className="flex justify-end gap-2 pt-2">
        <OutlineBtn onClick={onClose} disabled={busy}>Cancel</OutlineBtn>
        <PrimaryBtn onClick={handleSave} disabled={busy}>
          {busy ? 'Saving…' : course ? 'Save changes' : 'Add course'}
        </PrimaryBtn>
      </div>
    </>
  )
}

export default function CoursesPage() {
  const [search,   setSearch]   = useState('')
  const [category, setCategory] = useState('all')
  const [status,   setStatus]   = useState<'all' | 'active' | 'inactive'>('all')
  const [page,     setPage]     = useState(1)
  const [slideOpen,  setSlideOpen]  = useState(false)
  const [editTarget, setEditTarget] = useState<CrosscheckCourse | null>(null)
  const [delTarget,  setDelTarget]  = useState<CrosscheckCourse | null>(null)
  const [delBusy,    setDelBusy]    = useState(false)

  const { data, loading, refetch } = useCourses({
    search, category: category === 'all' ? undefined : category,
    status, page, limit: 15,
  })

  async function handleDelete() {
    if (!delTarget) return
    setDelBusy(true)
    try {
      await crosscheckService.courses.remove(delTarget.id)
      toast.success('Course deleted'); setDelTarget(null); refetch()
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Cannot delete — course in use') }
    finally { setDelBusy(false) }
  }

  return (
    <AdminShell
      title="Courses"
      sub="Configure O'Level requirements, JAMB subjects, and cutoff scores."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'Courses' }]}
      actions={
        <>
          <button onClick={() => refetch()} className="w-8 h-8 flex items-center justify-center border border-stone-200 rounded-sm text-stone-500 hover:border-stone-400 transition-colors">
            <RefreshCw size={13} />
          </button>
          <button
            onClick={() => { setEditTarget(null); setSlideOpen(true) }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
          >
            <Plus size={12} /> Add Course
          </button>
        </>
      }
    >
      {/* Filters */}
      <div className="flex gap-2.5 flex-wrap">
        <div className="flex-1 min-w-[200px] max-w-sm">
          <SearchBox value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search courses…" />
        </div>
        <select value={category} onChange={e => { setCategory(e.target.value); setPage(1) }}
          className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none">
          <option value="all">All categories</option>
          {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={status} onChange={e => { setStatus(e.target.value as any); setPage(1) }}
          className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none">
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {loading
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !data?.items?.length
        ? <EmptyState icon="🎓" message="No courses found." action={
            <button onClick={() => setSlideOpen(true)} className="text-[12px] text-blue-600 hover:underline">Add the first course</button>
          } />
        : <>
            <AdminTable head={[
              { label: 'Course',    width: 'auto' },
              { label: 'Category',  width: '130px' },
              { label: 'Config',    width: '190px' },
              { label: 'Status',    width: '80px',  align: 'center' },
              { label: '',          width: '110px', align: 'right' },
            ]}>
              {data.items.map(c => {
                const hasOlevel  = (c._count?.olevelRequirements ?? 0) > 0
                const hasJamb    = (c._count?.jambSubjects ?? 0) > 0
                const hasCutoff  = !!c.cutoffs
                return (
                  <tr key={c.id} className="hover:bg-stone-50 transition-colors">
                    <TD>
                      <div className="font-medium truncate">{c.name}</div>
                      {c.description && <div className="text-[11px] text-stone-400 truncate mt-0.5">{c.description}</div>}
                    </TD>
                    <TD>
                      <span className="text-[11px] px-1.5 py-0.5 bg-stone-50 text-stone-600 border border-stone-200 rounded-sm">{c.category}</span>
                    </TD>
                    <TD>
                      <div className="flex items-center gap-3">
                        <ConfigDot ok={hasOlevel} label="O'Level" />
                        <ConfigDot ok={hasJamb}   label="JAMB" />
                        <ConfigDot ok={hasCutoff} label="Cutoff" />
                      </div>
                    </TD>
                    <TD align="center"><StatusPill active={c.status} /></TD>
                    <TD align="right">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/dashboard/crosscheck/admin/courses/${c.id}`}
                          className="inline-flex items-center gap-1 text-[11px] px-2 py-1 border border-stone-200 rounded-sm text-stone-600 hover:border-blue-500 hover:text-blue-600 transition-colors"
                        >
                          Manage <ChevronRight size={11} />
                        </Link>
                        <GhostBtn onClick={() => { setEditTarget(c); setSlideOpen(true) }}><Pencil size={12} /></GhostBtn>
                        <GhostBtn onClick={() => setDelTarget(c)} danger><Trash2 size={12} /></GhostBtn>
                      </div>
                    </TD>
                  </tr>
                )
              })}
            </AdminTable>
            <Pagination
              page={page} pages={data.pagination.pages}
              total={data.pagination.total} noun="courses"
              onPrev={() => setPage(p => p - 1)} onNext={() => setPage(p => p + 1)}
            />
          </>
      }

      <SlideOver
        open={slideOpen} onClose={() => setSlideOpen(false)}
        title={editTarget ? 'Edit course' : 'Add course'}
      >
        <CourseForm course={editTarget} onSaved={refetch} onClose={() => setSlideOpen(false)} />
      </SlideOver>

      <ConfirmDialog
        open={!!delTarget} onClose={() => setDelTarget(null)} onConfirm={handleDelete}
        title="Delete course?" danger busy={delBusy}
        message={<>Delete <strong>{delTarget?.name}</strong>? This removes all associated requirements. Courses with existing check requests cannot be deleted.</>}
      />
    </AdminShell>
  )
}
'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Plus, Pencil, Trash2, Settings2, RefreshCw } from 'lucide-react'
import { useSchools, useSchoolCategories, useCreateSchool, useUpdateSchool, useDeleteSchool } from '@/hooks/use-crosscheck'
import { School } from '@/lib/services/crosscheck.service'
import {
  AdminShell, SearchBox, SlideOver, ConfirmDialog, StatusPill,
  Field, Inp, Sel, Toggle, PrimaryBtn, OutlineBtn, ErrBox,
  GhostBtn, EmptyState, Pagination,
} from '../ui'
import { toast } from 'sonner'

const OWNERSHIPS = ['Federal', 'State', 'Private', 'Mission', 'Other']

type SchoolForm = { name: string; categoryId: string; ownership: string; status: boolean }
const defaultForm: SchoolForm = { name: '', categoryId: '', ownership: '', status: true }

function SchoolForm({ school, onSaved, onClose }: {
  school: School | null
  onSaved: () => void
  onClose: () => void
}) {
  const [form, setForm] = useState<SchoolForm>(
    school
      ? { name: school.name, categoryId: school.categoryId, ownership: school.ownership, status: school.status }
      : defaultForm
  )
  const [err,  setErr]  = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const { data: categories } = useSchoolCategories()
  const createMutation = useCreateSchool()
  const updateMutation = useUpdateSchool()

  async function handleSave() {
    if (!form.name.trim())    { setErr('School name is required.'); return }
    if (!form.categoryId)     { setErr('Select a category.'); return }
    if (!form.ownership)      { setErr('Select ownership.'); return }
    setBusy(true); setErr(null)
    try {
      if (school) {
        await updateMutation.mutateAsync({ id: school.id, dto: form })
        toast.success('School updated')
      } else {
        await createMutation.mutateAsync(form)
        toast.success('School created')
      }
      onSaved(); onClose()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed') }
    finally { setBusy(false) }
  }

  return (
    <>
      <ErrBox msg={err} />
      <Field label="School name" required>
        <Inp
          value={form.name}
          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          placeholder="e.g. University of Lagos"
        />
      </Field>
      <Field label="Category" required>
        <Sel value={form.categoryId} onChange={v => setForm(f => ({ ...f, categoryId: v }))} placeholder="Select category…">
          {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </Sel>
      </Field>
      <Field label="Ownership" required>
        <Sel value={form.ownership} onChange={v => setForm(f => ({ ...f, ownership: v }))} placeholder="Select ownership…">
          {OWNERSHIPS.map(o => <option key={o} value={o}>{o}</option>)}
        </Sel>
      </Field>
      <Toggle
        checked={form.status}
        onChange={v => setForm(f => ({ ...f, status: v }))}
        label="Active"
        sub="Inactive schools won't appear in crosscheck"
      />
      <div className="flex justify-end gap-2 pt-2">
        <OutlineBtn onClick={onClose} disabled={busy}>Cancel</OutlineBtn>
        <PrimaryBtn onClick={handleSave} disabled={busy}>
          {busy ? 'Saving…' : school ? 'Save changes' : 'Create school'}
        </PrimaryBtn>
      </div>
    </>
  )
}

export default function SchoolsPage() {
  const [search,   setSearch]   = useState('')
  const [catFilter, setCatFilter] = useState('')
  const [page,     setPage]     = useState(1)
  const [slideOpen,  setSlideOpen]  = useState(false)
  const [editTarget, setEditTarget] = useState<School | null>(null)
  const [delTarget,  setDelTarget]  = useState<School | null>(null)
  const [delBusy,    setDelBusy]    = useState(false)

  const { data, loading, refetch } = useSchools({
    search: search || undefined,
    categoryId: catFilter || undefined,
    page, limit: 15,
  })
  const { data: categories }  = useSchoolCategories()
  const deleteMutation         = useDeleteSchool()

  async function handleDelete() {
    if (!delTarget) return
    setDelBusy(true)
    try {
      await deleteMutation.mutateAsync(delTarget.id)
      toast.success('School deleted'); setDelTarget(null); refetch()
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Cannot delete — school in use') }
    finally { setDelBusy(false) }
  }

  return (
    <AdminShell
      title="Schools"
      sub="Manage universities and polytechnics with school-specific cutoffs and subject overrides."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'Schools' }]}
      actions={
        <>
          <button onClick={() => refetch()} className="w-8 h-8 flex items-center justify-center border border-stone-200 rounded-sm text-stone-500 hover:border-stone-400 transition-colors">
            <RefreshCw size={13} />
          </button>
          <button
            onClick={() => { setEditTarget(null); setSlideOpen(true) }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
          >
            <Plus size={12} /> Add School
          </button>
        </>
      }
    >
      {/* Filters */}
      <div className="flex gap-2.5 flex-wrap">
        <div className="flex-1 min-w-[200px] max-w-sm">
          <SearchBox value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search schools…" />
        </div>
        <select
          value={catFilter} onChange={e => { setCatFilter(e.target.value); setPage(1) }}
          className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none"
        >
          <option value="">All categories</option>
          {categories?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      {loading
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !data?.items?.length
        ? <EmptyState icon="🏫" message="No schools found." action={
            <button onClick={() => setSlideOpen(true)} className="text-[12px] text-blue-600 hover:underline">Add the first school</button>
          } />
        : <>
            {/* School cards — grid for schools because they benefit from visual separation */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
              {data.items.map(school => (
                <div key={school.id} className="bg-white border border-stone-200 rounded-sm overflow-hidden hover:shadow-sm transition-shadow">
                  <div className="px-4 py-3 border-b border-stone-100 flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-stone-900 truncate">{school.name}</div>
                      <div className="text-[11px] text-stone-500 mt-0.5">
                        {school.category?.name ?? 'Unknown'} · {school.ownership}
                      </div>
                    </div>
                    <StatusPill active={school.status} />
                  </div>
                  <div className="px-4 py-2 flex items-center gap-4 text-[11px] text-stone-500 border-b border-stone-100">
                    <span><strong className="text-stone-900 font-medium">{school._count?.courses ?? 0}</strong> courses</span>
                    <span><strong className="text-stone-900 font-medium">{school._count?.cutoffs ?? 0}</strong> cutoffs</span>
                  </div>
                  <div className="px-3 py-2.5 flex items-center gap-1.5">
                    <Link
                      href={`/dashboard/crosscheck/admin/schools/${school.id}`}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
                    >
                      <Settings2 size={12} /> Manage
                    </Link>
                    <GhostBtn onClick={() => { setEditTarget(school); setSlideOpen(true) }}>
                      <Pencil size={12} />
                    </GhostBtn>
                    <GhostBtn onClick={() => setDelTarget(school)} danger>
                      <Trash2 size={12} />
                    </GhostBtn>
                  </div>
                </div>
              ))}
            </div>

            <Pagination
              page={page} pages={data.pagination.pages}
              total={data.pagination.total} noun="schools"
              onPrev={() => setPage(p => p - 1)} onNext={() => setPage(p => p + 1)}
            />
          </>
      }

      <SlideOver
        open={slideOpen} onClose={() => setSlideOpen(false)}
        title={editTarget ? 'Edit school' : 'Add school'}
        sub={editTarget ? 'Update school details.' : 'Add a university or polytechnic to the crosscheck system.'}
      >
        <SchoolForm school={editTarget} onSaved={refetch} onClose={() => setSlideOpen(false)} />
      </SlideOver>

      <ConfirmDialog
        open={!!delTarget} onClose={() => setDelTarget(null)} onConfirm={handleDelete}
        title="Delete school?" danger busy={delBusy}
        message={<>Delete <strong>{delTarget?.name}</strong>? This cannot be undone.</>}
      />
    </AdminShell>
  )
}
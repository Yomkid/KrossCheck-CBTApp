'use client'

import { useState } from 'react'
import { Plus, Globe, Lock, Pencil, Trash2, RefreshCw, Upload } from 'lucide-react'
import { useSubjects } from '@/hooks/use-crosscheck'
import { crosscheckService, type OlevelSubject } from '@/lib/services/crosscheck.service'
import {
  AdminShell, AdminTable, TD, SearchBox, SlideOver,
  Field, Inp, Sel, Toggle, PrimaryBtn, OutlineBtn,
  ErrBox, StatusPill, EmptyState, GhostBtn, Pagination, ConfirmDialog,
} from '../ui'
import { toast } from 'sonner'
import { BulkUploadModal } from '../components/BulkUploadModal';


function SubjectForm({
  subject, onSaved, onClose,
}: {
  subject: OlevelSubject | null
  onSaved: () => void
  onClose: () => void
}) {
  const [name, setName] = useState(subject?.name ?? '')
  const [code, setCode] = useState(subject?.code ?? '')
  const [isGlobal, setIsGlobal] = useState(subject?.isGlobalCompulsory ?? false)
  const [active, setActive] = useState(subject?.status ?? true)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  async function handleSave() {
    if (!name.trim() || !code.trim()) { setErr('Name and code are required.'); return }
    setBusy(true); setErr(null)
    try {
      if (subject) {
        await crosscheckService.subjects.update(subject.id, { name, code, isGlobalCompulsory: isGlobal, status: active })
      } else {
        await crosscheckService.subjects.create({ name, code, isGlobalCompulsory: isGlobal, status: active })
      }
      toast.success(subject ? 'Subject updated' : 'Subject added')
      onSaved(); onClose()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed to save.') }
    finally { setBusy(false) }
  }

  return (
    <>
      <ErrBox msg={err} />
      <Field label="Subject name" required>
        <Inp value={name} onChange={e => setName(e.target.value)} placeholder="e.g. English Language" />
      </Field>
      <Field label="Code" required>
        <Inp
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. ENG"
          maxLength={10}
        />
        <div className="text-[11px] text-stone-400">Uppercase letters, numbers, hyphens only.</div>
      </Field>
      <Toggle
        checked={isGlobal}
        onChange={setIsGlobal}
        label="Globally compulsory"
        sub="Mark as globally required (English Language only)"
      />
      <Toggle
        checked={active}
        onChange={setActive}
        label="Active"
        sub="Inactive subjects won't appear in checks"
      />
      <div className="flex justify-end gap-2 pt-2">
        <OutlineBtn onClick={onClose} disabled={busy}>Cancel</OutlineBtn>
        <PrimaryBtn onClick={handleSave} disabled={busy}>
          {busy ? 'Saving…' : subject ? 'Save changes' : 'Add subject'}
        </PrimaryBtn>
      </div>
    </>
  )
}

export default function SubjectsPage() {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | 'active' | 'inactive'>('all')
  const [page, setPage] = useState(1)
  const [slideOpen, setSlideOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<OlevelSubject | null>(null)
  const [delTarget, setDelTarget] = useState<OlevelSubject | null>(null)
  const [delBusy, setDelBusy] = useState(false)
  const [showBulkUpload, setShowBulkUpload] = useState(false);


  const { data, loading, refetch } = useSubjects({ search, status, page, limit: 20 })

  function openAdd() { setEditTarget(null); setSlideOpen(true) }
  function openEdit(s: OlevelSubject) { setEditTarget(s); setSlideOpen(true) }

  async function handleDelete() {
    if (!delTarget) return
    setDelBusy(true)
    try {
      await crosscheckService.subjects.remove(delTarget.id)
      toast.success('Subject deleted'); setDelTarget(null); refetch()
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Cannot delete — subject is in use') }
    finally { setDelBusy(false) }
  }

  return (
    <AdminShell
      title="O'Level Subjects"
      sub="Manage subjects used in eligibility checks."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'Subjects' }]}
      actions={
        <>
          <button onClick={() => refetch()} className="w-8 h-8 flex items-center justify-center border border-stone-200 rounded-sm text-stone-500 hover:border-stone-400 transition-colors">
            <RefreshCw size={13} />
          </button>
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
          >
            <Plus size={12} /> Add Subject
          </button>
          <button
            onClick={() => setShowBulkUpload(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-stone-200 rounded-sm text-[12px] text-stone-700 hover:border-blue-500 hover:text-blue-600 transition-colors"
          >
            <Upload size={12} />
            Bulk Upload
          </button>
        </>
      }
    >

      {showBulkUpload && (
        <BulkUploadModal
          isOpen={true}
          onClose={() => setShowBulkUpload(false)}
          entity="subjects"
          onSuccess={() => {
            // Refetch subjects list
            refetch();
          }}
        />
      )}
      {/* Filters */}
      <div className="flex gap-2.5 flex-wrap">
        <div className="flex-1 min-w-[200px] max-w-sm">
          <SearchBox value={search} onChange={v => { setSearch(v); setPage(1) }} placeholder="Search subjects…" />
        </div>
        <select
          value={status} onChange={e => { setStatus(e.target.value as any); setPage(1) }}
          className="h-9 border border-stone-200 rounded-sm px-2.5 text-[13px] text-stone-900 bg-white outline-none appearance-none"
        >
          <option value="all">All status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      {/* Table */}
      {loading
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !data?.items?.length
          ? <EmptyState icon="📚" message="No subjects found." action={
            <button onClick={openAdd} className="text-[12px] text-blue-600 hover:underline">Add the first subject</button>
          } />
          : <>
            <AdminTable head={[
              { label: 'Subject', width: 'auto' },
              { label: 'Code', width: '80px' },
              { label: 'Status', width: '80px', align: 'center' },
              { label: 'Usage', width: '80px', align: 'center' },
              { label: '', width: '80px', align: 'right' },
            ]}>
              {data.items.map(s => (
                <tr key={s.id} className="hover:bg-stone-50 transition-colors">
                  <TD>
                    <div className="flex items-center gap-2">
                      {s.isGlobalCompulsory
                        ? <Globe size={13} className="text-blue-500 shrink-0" />
                        : <span className="w-3.5 shrink-0" />
                      }
                      <span className="font-medium">{s.name}</span>
                      {s.isGlobalCompulsory && (
                        <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 text-blue-700 border border-blue-200 rounded-sm">Global</span>
                      )}
                    </div>
                  </TD>
                  <TD><span className="font-mono text-[12px] text-stone-500">{s.code}</span></TD>
                  <TD align="center"><StatusPill active={s.status} /></TD>
                  <TD align="center">
                    <span className="text-[12px] text-stone-500">{s._count?.olevelResults ?? 0}</span>
                  </TD>
                  <TD align="right">
                    <div className="flex items-center justify-end gap-1.5">
                      {s.isGlobalCompulsory
                        ? <Lock size={13} className="text-stone-300" />
                        : <>
                          <GhostBtn onClick={() => openEdit(s)}><Pencil size={12} /></GhostBtn>
                          <GhostBtn onClick={() => setDelTarget(s)} danger><Trash2 size={12} /></GhostBtn>
                        </>
                      }
                    </div>
                  </TD>
                </tr>
              ))}
            </AdminTable>

            <Pagination
              page={page} pages={data.pagination.pages}
              total={data.pagination.total} noun="subjects"
              onPrev={() => setPage(p => p - 1)} onNext={() => setPage(p => p + 1)}
            />
          </>
      }

      <SlideOver
        open={slideOpen} onClose={() => setSlideOpen(false)}
        title={editTarget ? 'Edit subject' : 'Add subject'}
        sub={editTarget ? `Editing "${editTarget.name}"` : "Add a new O'Level subject."}
      >
        <SubjectForm subject={editTarget} onSaved={refetch} onClose={() => setSlideOpen(false)} />
      </SlideOver>

      <ConfirmDialog
        open={!!delTarget} onClose={() => setDelTarget(null)} onConfirm={handleDelete}
        title="Delete subject?" danger busy={delBusy}
        message={<>Delete <strong>{delTarget?.name}</strong>? Subjects currently in use cannot be deleted.</>}
      />
    </AdminShell>



  )
}
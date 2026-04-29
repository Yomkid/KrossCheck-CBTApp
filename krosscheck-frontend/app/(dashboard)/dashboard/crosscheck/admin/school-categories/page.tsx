'use client'

import { useState } from 'react'
import { Plus, Pencil, Trash2, Layers } from 'lucide-react'
import {
  useSchoolCategories, useCreateSchoolCategory,
  useUpdateSchoolCategory, useDeleteSchoolCategory,
} from '@/hooks/use-crosscheck'
import {
  AdminShell, AdminTable, TD, SlideOver, ConfirmDialog,
  Field, Inp, PrimaryBtn, OutlineBtn, ErrBox, GhostBtn, EmptyState,
} from '../ui'
import { toast } from 'sonner'

function CategoryForm({ cat, onSaved, onClose }: { cat: any; onSaved: () => void; onClose: () => void }) {
  const [name, setName] = useState(cat?.name ?? '')
  const [code, setCode] = useState(cat?.code ?? '')
  const [err,  setErr]  = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const createMutation = useCreateSchoolCategory()
  const updateMutation = useUpdateSchoolCategory()

  async function handleSave() {
    if (!name.trim() || !code.trim()) { setErr('Name and code are required.'); return }
    if (!/^[A-Z0-9_]+$/.test(code.toUpperCase())) { setErr('Code: uppercase letters, numbers, underscores only.'); return }
    setBusy(true); setErr(null)
    try {
      if (cat) {
        await updateMutation.mutateAsync({ id: cat.id, dto: { name, code: code.toUpperCase() } })
        toast.success('Category updated')
      } else {
        await createMutation.mutateAsync({ name, code: code.toUpperCase() })
        toast.success('Category created')
      }
      onSaved(); onClose()
    } catch (e: any) { setErr(e?.response?.data?.message ?? 'Failed') }
    finally { setBusy(false) }
  }

  return (
    <>
      <ErrBox msg={err} />
      <Field label="Name" required>
        <Inp value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Federal University" />
      </Field>
      <Field label="Code" required>
        <Inp
          value={code}
          onChange={e => setCode(e.target.value.toUpperCase())}
          placeholder="e.g. FED_UNI"
          className="font-mono"
        />
        <div className="text-[11px] text-stone-400">Uppercase letters, numbers, underscores only.</div>
      </Field>
      <div className="flex justify-end gap-2 pt-2">
        <OutlineBtn onClick={onClose} disabled={busy}>Cancel</OutlineBtn>
        <PrimaryBtn onClick={handleSave} disabled={busy}>
          {busy ? 'Saving…' : cat ? 'Update' : 'Create'}
        </PrimaryBtn>
      </div>
    </>
  )
}

export default function SchoolCategoriesPage() {
  const { data: cats, loading, refetch } = useSchoolCategories()
  const deleteMutation = useDeleteSchoolCategory()

  const [slideOpen,  setSlideOpen]  = useState(false)
  const [editTarget, setEditTarget] = useState<any>(null)
  const [delTarget,  setDelTarget]  = useState<any>(null)
  const [delBusy,    setDelBusy]    = useState(false)

  async function handleDelete() {
    if (!delTarget) return
    setDelBusy(true)
    try {
      await deleteMutation.mutateAsync(delTarget.id)
      toast.success('Category deleted'); setDelTarget(null); refetch()
    } catch (e: any) { toast.error(e?.response?.data?.message ?? 'Cannot delete — category in use') }
    finally { setDelBusy(false) }
  }

  return (
    <AdminShell
      title="School Categories"
      sub="Manage institution types like Federal University, State Polytechnic."
      breadcrumbs={[{ label: 'Admin', href: '/dashboard/crosscheck/admin' }, { label: 'School Categories' }]}
      actions={
        <button
          onClick={() => { setEditTarget(null); setSlideOpen(true) }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-[12px] font-medium rounded-sm transition-colors"
        >
          <Plus size={12} /> Add Category
        </button>
      }
    >
      {loading
        ? <div className="text-[12px] text-stone-400">Loading…</div>
        : !cats?.length
        ? <EmptyState icon="🏛" message="No school categories found." />
        : <AdminTable head={[
            { label: 'Name',  width: 'auto' },
            { label: 'Code',  width: '120px' },
            { label: 'Schools', width: '80px', align: 'center' },
            { label: '',      width: '80px',  align: 'right' },
          ]}>
            {cats.map(c => (
              <tr key={c.id} className="hover:bg-stone-50 transition-colors">
                <TD><span className="font-medium">{c.name}</span></TD>
                <TD><span className="font-mono text-[12px] text-stone-500">{c.code}</span></TD>
                <TD align="center">
                  <span className="text-[12px] text-stone-500">{(c as any)._count?.schools ?? '—'}</span>
                </TD>
                <TD align="right">
                  <div className="flex items-center justify-end gap-1.5">
                    <GhostBtn onClick={() => { setEditTarget(c); setSlideOpen(true) }}><Pencil size={12} /></GhostBtn>
                    <GhostBtn onClick={() => setDelTarget(c)} danger><Trash2 size={12} /></GhostBtn>
                  </div>
                </TD>
              </tr>
            ))}
          </AdminTable>
      }

      <SlideOver
        open={slideOpen} onClose={() => setSlideOpen(false)}
        title={editTarget ? 'Edit category' : 'Add category'}
      >
        <CategoryForm cat={editTarget} onSaved={refetch} onClose={() => setSlideOpen(false)} />
      </SlideOver>

      <ConfirmDialog
        open={!!delTarget} onClose={() => setDelTarget(null)} onConfirm={handleDelete}
        title="Delete category?" danger busy={delBusy}
        message={<>Delete <strong>{delTarget?.name}</strong>? Categories with schools or cutoffs cannot be deleted.</>}
      />
    </AdminShell>
  )
}
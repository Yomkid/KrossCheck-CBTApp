'use client'

import { useState, useEffect } from 'react'
import {
  useSchools,
  useSchoolCategories,
  useCreateSchool,
  useUpdateSchool,
  useDeleteSchool,
} from '@/hooks/use-crosscheck'
import { School } from '@/lib/services/crosscheck.service'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/system/switch'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/system/sheet'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/system/alert-dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Plus, Search, Pencil, Trash2, Settings2, Building2 } from 'lucide-react'
import Link from 'next/link'
import { toast } from 'sonner'

const OWNERSHIPS = ['Federal', 'State', 'Private', 'Mission', 'Other']

type SchoolForm = {
  name: string
  categoryId: string
  ownership: string
  status: boolean
}

const defaultForm: SchoolForm = { name: '', categoryId: '', ownership: '', status: true }

export default function SchoolsPage() {
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [page, setPage] = useState(1)

  const [sheetOpen, setSheetOpen] = useState(false)
  const [editTarget, setEditTarget] = useState<School | null>(null)
  const [form, setForm] = useState<SchoolForm>(defaultForm)
  const [deleteTarget, setDeleteTarget] = useState<School | null>(null)

  // Get refetch from useSchools
  const { data, loading, refetch } = useSchools({
    search: search || undefined,
    categoryId: categoryFilter || undefined,
    page,
    limit: 15,
  })
  const { data: categories } = useSchoolCategories()
  const createMutation = useCreateSchool()
  const updateMutation = useUpdateSchool()
  const deleteMutation = useDeleteSchool()

  function openCreate() {
    setEditTarget(null)
    setForm(defaultForm)
    setSheetOpen(true)
  }

  function openEdit(school: School) {
    setEditTarget(school)
    setForm({
      name: school.name,
      categoryId: school.categoryId,
      ownership: school.ownership,
      status: school.status,
    })
    setSheetOpen(true)
  }

  async function handleSubmit() {
    // Validate
    if (!form.name.trim()) {
      toast.error('School name is required')
      return
    }
    if (!form.categoryId) {
      toast.error('Please select a category')
      return
    }
    if (!form.ownership) {
      toast.error('Please select ownership')
      return
    }

    try {
      if (editTarget) {
        await updateMutation.mutateAsync({ id: editTarget.id, dto: form })
        toast.success('School updated')
      } else {
        await createMutation.mutateAsync(form)
        toast.success('School created')
      }
      setSheetOpen(false)
      // Refresh the list after successful save
      await refetch()
    } catch (e: any) {
      console.error('Save error:', e)
      toast.error(e?.response?.data?.message ?? 'Something went wrong')
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return
    try {
      await deleteMutation.mutateAsync(deleteTarget.id)
      toast.success('School deleted')
      setDeleteTarget(null)
      // Refresh the list after successful delete
      await refetch()
    } catch (e: any) {
      toast.error(e?.response?.data?.message ?? 'Cannot delete — school is in use')
    }
  }

  const isSubmitting = createMutation.isPending || updateMutation.isPending

  // Debug: Log form values when they change
  useEffect(() => {
    console.log('Form values:', { categoryId: form.categoryId, ownership: form.ownership })
  }, [form.categoryId, form.ownership])

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Schools</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Manage universities and polytechnics with school-specific cutoffs and subject overrides
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4 mr-2" />
          Add School
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            className="pl-9"
            placeholder="Search schools..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1) }}
          />
        </div>
        <Select value={categoryFilter || 'all'} onValueChange={(v) => { setCategoryFilter(v === 'all' ? '' : v); setPage(1) }}>
          <SelectTrigger className="w-48">
            <SelectValue placeholder="All Categories" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Categories</SelectItem>
            {categories?.map((c) => (
              <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Schools Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 9 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-5 space-y-3">
                <Skeleton className="h-5 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
                <div className="flex gap-2 mt-3">
                  <Skeleton className="h-8 w-20 rounded" />
                  <Skeleton className="h-8 w-20 rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : !data?.items.length ? (
        <div className="text-center py-20">
          <Building2 className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
          <p className="text-muted-foreground text-sm">No schools found</p>
          <Button variant="outline" size="sm" className="mt-3" onClick={openCreate}>
            Add your first school
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.items.map((school) => (
            <Card key={school.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-1">
                  <p className="font-medium text-sm leading-snug flex-1 min-w-0 pr-2 truncate">{school.name}</p>
                  <Badge variant={school.status ? 'default' : 'secondary'} className="text-xs shrink-0">
                    {school.status ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <span className="text-xs text-muted-foreground">
                    {school.category?.name ?? 'Unknown Category'}
                  </span>
                  <span className="text-muted-foreground">·</span>
                  <span className="text-xs text-muted-foreground">{school.ownership}</span>
                </div>

                {/* Stats */}
                <div className="flex gap-4 mt-3 py-3 border-t border-b text-xs text-muted-foreground">
                  <span><strong className="text-foreground">{school._count?.courses ?? 0}</strong> courses</span>
                  <span><strong className="text-foreground">{school._count?.cutoffs ?? 0}</strong> cutoffs</span>
                </div>

                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="flex-1" asChild>
                    <Link href={`/dashboard/crosscheck/admin/schools/${school.id}`}>
                      <Settings2 className="h-3.5 w-3.5 mr-1.5" />
                      Manage
                    </Link>
                  </Button>
                  <Button size="icon" variant="ghost" className="h-8 w-8" onClick={() => openEdit(school)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-destructive hover:text-destructive"
                    onClick={() => setDeleteTarget(school)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Pagination */}
      {data && data.pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {page} of {data.pagination.pages} · {data.pagination.total} schools</span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
            <Button variant="outline" size="sm" disabled={page >= data.pagination.pages} onClick={() => setPage(p => p + 1)}>Next</Button>
          </div>
        </div>
      )}

      {/* Sheet */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editTarget ? 'Edit School' : 'Add School'}</SheetTitle>
            <SheetDescription>
              {editTarget ? 'Update school details.' : 'Add a university or polytechnic to the crosscheck system.'}
            </SheetDescription>
          </SheetHeader>
          <div className="space-y-5 mt-6">
            <div className="space-y-2">
              <Label>School Name <span className="text-destructive">*</span></Label>
              <Input
                placeholder="e.g. University of Lagos"
                value={form.name}
                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Category <span className="text-destructive">*</span></Label>
              <Select
                value={form.categoryId || undefined}
                onValueChange={(v) => {
                  console.log('Category selected:', v)
                  setForm(f => ({ ...f, categoryId: v }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {!form.categoryId && (
                <p className="text-xs text-amber-600 mt-1">Please select a category</p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Ownership <span className="text-destructive">*</span></Label>
              <Select
                value={form.ownership || undefined}
                onValueChange={(v) => {
                  console.log('Ownership selected:', v)
                  setForm(f => ({ ...f, ownership: v }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select ownership" />
                </SelectTrigger>
                <SelectContent>
                  {OWNERSHIPS.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                </SelectContent>
              </Select>
              {!form.ownership && (
                <p className="text-xs text-amber-600 mt-1">Please select ownership</p>
              )}
            </div>
            <div className="flex items-center justify-between rounded-lg border p-4">
              <div>
                <p className="text-sm font-medium">Active</p>
                <p className="text-xs text-muted-foreground mt-0.5">Inactive schools won't appear in crosscheck</p>
              </div>
              <Switch
                checked={form.status}
                onCheckedChange={(v) => setForm(f => ({ ...f, status: v }))}
              />
            </div>
          </div>
          <SheetFooter className="mt-8">
            <Button variant="outline" onClick={() => setSheetOpen(false)} disabled={isSubmitting}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? 'Saving...' : editTarget ? 'Update School' : 'Create School'}
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      {/* Delete */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete School</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={handleDelete}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
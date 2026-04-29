// app/(dashboard)/dashboard/crosscheck/admin/school-categories/page.tsx
'use client'

import { useState } from 'react'
import {
    useSchoolCategories,
    useCreateSchoolCategory,
    useUpdateSchoolCategory,
    useDeleteSchoolCategory,
} from '@/hooks/use-crosscheck'
import { SchoolCategory } from '@/lib/services/crosscheck.service'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog'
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
import { Plus, Pencil, Trash2, Layers } from 'lucide-react'
import { toast } from 'sonner'

type CategoryForm = {
    name: string
    code: string
}

const defaultForm: CategoryForm = { name: '', code: '' }

export default function SchoolCategoriesPage() {
    const { data: categories, loading, refetch } = useSchoolCategories()
    const createMutation = useCreateSchoolCategory()
    const updateMutation = useUpdateSchoolCategory()
    const deleteMutation = useDeleteSchoolCategory()

    const [dialogOpen, setDialogOpen] = useState(false)
    const [editTarget, setEditTarget] = useState<SchoolCategory | null>(null)
    const [form, setForm] = useState<CategoryForm>(defaultForm)
    const [deleteTarget, setDeleteTarget] = useState<SchoolCategory | null>(null)

    function openCreate() {
        setEditTarget(null)
        setForm(defaultForm)
        setDialogOpen(true)
    }

    function openEdit(category: SchoolCategory) {
        setEditTarget(category)
        setForm({
            name: category.name,
            code: category.code,
        })
        setDialogOpen(true)
    }

    async function handleSubmit() {
        if (!form.name.trim() || !form.code.trim()) {
            toast.error('Name and code are required')
            return
        }

        // Validate code format (uppercase, letters, numbers, underscores only)
        if (!/^[A-Z0-9_]+$/.test(form.code.toUpperCase())) {
            toast.error('Code must contain only uppercase letters, numbers, and underscores')
            return
        }

        try {
            if (editTarget) {
                await updateMutation.mutateAsync({
                    id: editTarget.id,
                    dto: {
                        name: form.name,
                        code: form.code.toUpperCase(),
                    },
                })
                toast.success('Category updated')
            } else {
                await createMutation.mutateAsync({
                    name: form.name,
                    code: form.code.toUpperCase(),
                })
                toast.success('Category created')
            }
            setDialogOpen(false)
            refetch()
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Something went wrong')
        }
    }

    async function handleDelete() {
        if (!deleteTarget) return
        try {
            await deleteMutation.mutateAsync(deleteTarget.id)
            toast.success('Category deleted')
            setDeleteTarget(null)
            refetch()
        } catch (e: any) {
            toast.error(e?.response?.data?.message ?? 'Cannot delete category with existing schools or cutoffs')
        }
    }

    return (
        <div className="space-y-6 p-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">School Categories</h1>
                    <p className="text-sm text-muted-foreground mt-1">
                        Manage categories like Federal University, State Polytechnic, etc.
                    </p>
                </div>
                <Button onClick={openCreate}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Category
                </Button>
            </div>

            {/* Categories Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <Card key={i}>
                            <CardContent className="p-5 space-y-3">
                                <Skeleton className="h-5 w-3/4" />
                                <Skeleton className="h-4 w-1/3" />
                                <div className="flex gap-2 mt-3">
                                    <Skeleton className="h-8 w-20 rounded" />
                                    <Skeleton className="h-8 w-20 rounded" />
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            ) : !categories?.length ? (
                <div className="text-center py-20">
                    <Layers className="h-10 w-10 text-muted-foreground mx-auto mb-3 opacity-40" />
                    <p className="text-muted-foreground text-sm">No school categories found</p>
                    <Button variant="outline" size="sm" className="mt-3" onClick={openCreate}>
                        Add your first category
                    </Button>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {categories.map((category) => (
                        <Card key={category.id} className="hover:shadow-md transition-shadow">
                            <CardContent className="p-5">
                                <div className="flex items-start justify-between mb-2">
                                    <div className="flex-1">
                                        <p className="font-medium text-sm">{category.name}</p>
                                        <Badge variant="outline" className="mt-1 text-xs font-mono">
                                            {category.code}
                                        </Badge>
                                    </div>
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="flex-1"
                                        onClick={() => openEdit(category)}
                                    >
                                        <Pencil className="h-3.5 w-3.5 mr-1.5" />
                                        Edit
                                    </Button>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        className="text-destructive hover:text-destructive"
                                        onClick={() => setDeleteTarget(category)}
                                    >
                                        <Trash2 className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            )}

            {/* Create/Edit Dialog */}
            <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{editTarget ? 'Edit Category' : 'Add Category'}</DialogTitle>
                        <DialogDescription>
                            {editTarget
                                ? 'Update the school category details.'
                                : 'Add a new school category (e.g., Federal University).'}
                        </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 mt-2">
                        <div className="space-y-2">
                            <Label>Category Name <span className="text-destructive">*</span></Label>
                            <Input
                                placeholder="e.g. Federal University"
                                value={form.name}
                                onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                            />
                        </div>
                        <div className="space-y-2">
                            <Label>Code <span className="text-destructive">*</span></Label>
                            <Input
                                placeholder="e.g. FED_UNI"
                                value={form.code}
                                onChange={(e) => setForm(f => ({ ...f, code: e.target.value.toUpperCase() }))}
                                className="font-mono"
                            />
                            <p className="text-xs text-muted-foreground">
                                Use uppercase letters, numbers, and underscores only (e.g., FED_UNI, STATE_POLY)
                            </p>
                        </div>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setDialogOpen(false)}>
                            Cancel
                        </Button>
                        <Button onClick={handleSubmit} disabled={createMutation.isPending || updateMutation.isPending}>
                            {createMutation.isPending || updateMutation.isPending
                                ? 'Saving...'
                                : editTarget
                                    ? 'Update Category'
                                    : 'Create Category'}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            {/* Delete Confirmation */}
            <AlertDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Category</AlertDialogTitle>
                        <AlertDialogDescription>
                            Are you sure you want to delete <strong>{deleteTarget?.name}</strong>?
                            {deleteTarget && (
                                <span className="block mt-2 text-amber-600">
                                    Note: Categories with existing schools or JAMB cutoffs cannot be deleted.
                                </span>
                            )}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                            onClick={handleDelete}
                        >
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    )
}
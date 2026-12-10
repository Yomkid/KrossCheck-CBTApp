'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { courseCategoriesService, CourseCategory, CategoryFilterDto, type CategoryTreeItem as CategoryTreeNode } from '@/lib/services/course-categories.service'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Trash, Edit, RefreshCw, Search, Plus, AlertCircle,
  MoreVertical, Eye, Filter, X, FolderTree, Layers,
  BookOpen, ChevronRight, ChevronDown, GripVertical,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog, DialogContent, DialogDescription,
  DialogFooter, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

// ── Helpers ────────────────────────────────────────────────────────────────

function getActiveBadge(isActive: boolean) {
  if (isActive) {
    return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Active</Badge>
  }
  return <Badge variant="outline" className="bg-gray-50 text-gray-500 border-gray-200 text-xs">Inactive</Badge>
}

// ── Create/Edit Dialog ─────────────────────────────────────────────────────

function CategoryFormDialog({
  open,
  onOpenChange,
  category,
  parentCategories,
  onSuccess,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  category?: CourseCategory | null
  parentCategories: { id: string; name: string }[]
  onSuccess: () => void
}) {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    parentId: '',
    icon: '',
    order: 0,
    isActive: true,
  })

  useEffect(() => {
    if (category) {
      setForm({
        name: category.name,
        slug: category.slug,
        description: category.description || '',
        parentId: category.parentId || '',
        icon: category.icon || '',
        order: category.order,
        isActive: category.isActive,
      })
    } else {
      setForm({
        name: '',
        slug: '',
        description: '',
        parentId: '',
        icon: '',
        order: 0,
        isActive: true,
      })
    }
  }, [category, open])

  const handleSlugFromName = (name: string) => {
    if (!category) {
      setForm(prev => ({
        ...prev,
        name,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      }))
    } else {
      setForm(prev => ({ ...prev, name }))
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      if (category) {
        await courseCategoriesService.update(category.id, activeOrg.id, {
          name: form.name,
          slug: form.slug,
          description: form.description || undefined,
          parentId: form.parentId || undefined,
          icon: form.icon || undefined,
          order: form.order,
          isActive: form.isActive,
        })
        toast({ title: 'Category updated' })
      } else {
        await courseCategoriesService.create(activeOrg.id, {
          name: form.name,
          slug: form.slug,
          description: form.description || undefined,
          parentId: form.parentId || undefined,
          icon: form.icon || undefined,
          order: form.order,
          isActive: form.isActive,
        })
        toast({ title: 'Category created' })
      }
      onSuccess()
      onOpenChange(false)
    } catch (err: any) {
      toast({
        title: 'Save failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category ? 'Edit Category' : 'Create Category'}</DialogTitle>
          <DialogDescription>
            {category ? 'Update the category details below.' : 'Add a new course category to your organization.'}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <Label htmlFor="name">Name *</Label>
            <Input
              id="name"
              value={form.name}
              onChange={(e) => handleSlugFromName(e.target.value)}
              placeholder="e.g. Web Development"
              required
            />
          </div>
          <div>
            <Label htmlFor="slug">Slug *</Label>
            <Input
              id="slug"
              value={form.slug}
              onChange={(e) => setForm(prev => ({ ...prev, slug: e.target.value }))}
              placeholder="web-development"
              required
            />
            <p className="text-xs text-gray-500 mt-1">Used in URLs: /courses/categories/web-development</p>
          </div>
          <div>
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              value={form.description}
              onChange={(e) => setForm(prev => ({ ...prev, description: e.target.value }))}
              placeholder="Brief description of this category..."
              rows={3}
            />
          </div>
          <div>
            <Label htmlFor="parentId">Parent Category</Label>
            <Select value={form.parentId} onValueChange={(v) => setForm(prev => ({ ...prev, parentId: v }))}>
              <SelectTrigger>
                <SelectValue placeholder="None (top-level category)" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">None (top-level)</SelectItem>
                {parentCategories
                  .filter(p => p.id !== category?.id)
                  .map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="icon">Icon (optional)</Label>
              <Input
                id="icon"
                value={form.icon}
                onChange={(e) => setForm(prev => ({ ...prev, icon: e.target.value }))}
                placeholder="e.g. code, chart, camera"
              />
            </div>
            <div>
              <Label htmlFor="order">Display Order</Label>
              <Input
                id="order"
                type="number"
                value={form.order}
                onChange={(e) => setForm(prev => ({ ...prev, order: parseInt(e.target.value) || 0 }))}
                min={0}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isActive"
              checked={form.isActive}
              onChange={(e) => setForm(prev => ({ ...prev, isActive: e.target.checked }))}
              className="h-4 w-4 rounded border-gray-300"
            />
            <Label htmlFor="isActive">Active (visible to students)</Label>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700">
              {saving ? 'Saving...' : category ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

// ── Tree View Component ─────────────────────────────────────────────────────

function CategoryTreeItem({
  category,
  level = 0,
  onEdit,
  onDelete,
}: {
  category: CategoryTreeNode
  level?: number
  onEdit: (category: CategoryTreeNode) => void
  onDelete: (category: CategoryTreeNode) => void
}) {
  const [expanded, setExpanded] = useState(level < 2)
  const hasChildren = category.children && category.children.length > 0

  return (
    <div>
      <div
        className="flex items-center gap-2 py-2 px-3 hover:bg-gray-50 rounded-lg group transition-colors"
        style={{ paddingLeft: `${level * 24 + 12}px` }}
      >
        {hasChildren ? (
          <button onClick={() => setExpanded(!expanded)} className="p-0.5 hover:bg-gray-200 rounded">
            {expanded ? <ChevronDown className="h-4 w-4 text-gray-500" /> : <ChevronRight className="h-4 w-4 text-gray-500" />}
          </button>
        ) : (
          <span className="w-5" />
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {category.icon && <span className="text-sm text-gray-500">{category.icon}</span>}
            <span className="font-medium text-gray-900 truncate">{category.name}</span>
            {getActiveBadge(category.isActive)}
            {category.courseCount > 0 && (
              <Badge variant="secondary" className="text-xs">
                {category.courseCount} course{category.courseCount !== 1 ? 's' : ''}
              </Badge>
            )}
          </div>
          {category.description && (
            <p className="text-sm text-gray-500 truncate mt-0.5">{category.description}</p>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => onEdit(category)}>
            <Edit className="h-3.5 w-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-red-500 hover:text-red-700 hover:bg-red-50"
            onClick={() => onDelete(category)}
          >
            <Trash className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
      {expanded && hasChildren && (
        <div>
          {category.children!.map((child) => (
            <CategoryTreeItem
              key={child.id}
              category={child}
              level={level + 1}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CategoriesListPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [categories, setCategories] = useState<CategoryTreeNode[]>([])
  const [flatCategories, setFlatCategories] = useState<CourseCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 20
  const [total, setTotal] = useState(0)
  const [retryCount, setRetryCount] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)
  const [viewMode, setViewMode] = useState<'tree' | 'table'>('tree')

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<CourseCategory | null>(null)

  // Delete confirmation
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [categoryToDelete, setCategoryToDelete] = useState<CourseCategory | null>(null)

  const fetchCategories = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      if (viewMode === 'tree') {
        // Fetch tree structure
        const tree = await courseCategoriesService.getTree(activeOrg.id)
        setCategories(tree)
        setTotal(tree.length)
      } else {
        // Fetch flat list with pagination
        const query: CategoryFilterDto = {
          search: search || undefined,
          isActive: statusFilter === 'active' ? true : statusFilter === 'inactive' ? false : undefined,
          rootOnly: statusFilter === 'root' ? true : undefined,
          page,
          limit: pageSize,
        }
        const data = await courseCategoriesService.list(activeOrg.id, query)
        setFlatCategories(data.data)
        setTotal(data.meta.total)
      }
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to load categories')
      toast({ title: 'Error loading categories', description: err.message || 'Please try again', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCategories()
  }, [activeOrg?.id, viewMode, search, statusFilter, page, retryCount])

  const handleCreate = () => {
    setEditingCategory(null)
    setDialogOpen(true)
  }

  const handleEdit = async (category: CourseCategory | CategoryTreeNode) => {
    if (!activeOrg?.id) return
    try {
      const fullCategory = await courseCategoriesService.getOne(category.id, activeOrg.id)
      setEditingCategory(fullCategory)
      setDialogOpen(true)
    } catch (err: any) {
      toast({
        title: 'Unable to load category',
        description: err.message || 'Please try again',
        variant: 'destructive',
      })
    }
  }

  const handleDeleteRequest = async (category: CourseCategory | CategoryTreeNode) => {
    if (!activeOrg?.id) return
    try {
      const fullCategory = await courseCategoriesService.getOne(category.id, activeOrg.id)
      setCategoryToDelete(fullCategory)
      setDeleteDialogOpen(true)
    } catch (err: any) {
      toast({
        title: 'Unable to load category',
        description: err.message || 'Please try again',
        variant: 'destructive',
      })
    }
  }

  const handleDeleteConfirm = async () => {
    if (!activeOrg?.id || !categoryToDelete) return
    setDeletingId(categoryToDelete.id)
    try {
      await courseCategoriesService.remove(categoryToDelete.id, activeOrg.id)
      toast({ title: 'Category deleted' })
      setDeleteDialogOpen(false)
      setCategoryToDelete(null)
      fetchCategories()
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setDeletingId(null)
    }
  }

  const parentOptions = viewMode === 'tree'
    ? categories.map(c => ({ id: c.id, name: c.name }))
    : flatCategories.map(c => ({ id: c.id, name: c.name }))

  const totalPages = Math.ceil(total / pageSize) || 1
  const activeFiltersCount = [statusFilter].filter(Boolean).length

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Course Categories</h1>
          <p className="text-gray-600 text-sm sm:text-base mt-1">Organize your courses into categories and subcategories</p>
        </div>
        <Button onClick={handleCreate} className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
          <Plus className="h-4 w-4 mr-2" />
          New Category
        </Button>
      </div>

      {/* Main Card */}
      <Card className="border-0 sm:border shadow-none sm:shadow-sm">
        <CardHeader className="pb-3 px-3 sm:px-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg sm:text-xl">Category List</CardTitle>
                <CardDescription className="text-sm">{total} categor{total !== 1 ? 'ies' : 'y'} found</CardDescription>
              </div>
              {/* View toggle */}
              <div className="flex bg-gray-100 rounded-lg p-0.5">
                <button
                  onClick={() => setViewMode('tree')}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${viewMode === 'tree' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <FolderTree className="h-4 w-4 inline mr-1" />
                  Tree
                </button>
                <button
                  onClick={() => setViewMode('table')}
                  className={`px-3 py-1.5 text-sm rounded-md transition-colors ${viewMode === 'table' ? 'bg-white shadow-sm font-medium text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}
                >
                  <Layers className="h-4 w-4 inline mr-1" />
                  Table
                </button>
              </div>
            </div>

            {/* Search + Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search categories..."
                  value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                  className="pl-10"
                />
              </div>

              {/* Mobile filter toggle */}
              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="sm:hidden">
                <Filter className="h-4 w-4 mr-1" />
                Filters
                {activeFiltersCount > 0 && (
                  <Badge className="ml-1 h-5 w-5 p-0 flex items-center justify-center text-xs">{activeFiltersCount}</Badge>
                )}
              </Button>

              {/* Desktop filters */}
              <div className="hidden sm:flex gap-2">
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    <SelectItem value="active">Active only</SelectItem>
                    <SelectItem value="inactive">Inactive only</SelectItem>
                    <SelectItem value="root">Root only</SelectItem>
                  </SelectContent>
                </Select>

                <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" size="sm">
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  <span className="hidden sm:inline ml-1">Refresh</span>
                </Button>
              </div>
            </div>

            {/* Mobile filters panel */}
            {showFilters && (
              <div className="sm:hidden bg-gray-50 p-3 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-sm">Filters</h3>
                  <Button variant="ghost" size="sm" onClick={() => setShowFilters(false)}><X className="h-4 w-4" /></Button>
                </div>
                <Select value={statusFilter} onValueChange={(v) => { setStatusFilter(v); setPage(1) }}>
                  <SelectTrigger><SelectValue placeholder="All categories" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All</SelectItem>
                    <SelectItem value="active">Active only</SelectItem>
                    <SelectItem value="inactive">Inactive only</SelectItem>
                    <SelectItem value="root">Root only</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" className="flex-1" onClick={() => { setStatusFilter(''); setShowFilters(false) }}>Clear</Button>
                  <Button className="flex-1 bg-blue-600" onClick={() => setShowFilters(false)}>Apply</Button>
                </div>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="px-3 sm:px-6">
          {/* Loading */}
          {loading && (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3 p-3">
                  <Skeleton className="h-5 w-5 rounded" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-4 w-16 ml-auto" />
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="bg-red-50 border border-red-200 p-6 rounded-lg text-center">
              <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
              <h3 className="font-medium text-red-800 mb-2">Failed to load categories</h3>
              <p className="text-sm text-red-600 mb-4">{error}</p>
              <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700 text-sm">
                <RefreshCw className="h-4 w-4 mr-2" /> Try Again
              </Button>
            </div>
          )}

          {/* Content */}
          {!loading && !error && (
            <>
              {/* Tree View */}
              {viewMode === 'tree' && (
                <div className="border rounded-lg">
                  {categories.length === 0 ? (
                    <div className="text-center py-12 text-gray-500">
                      <FolderTree className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                      <p className="font-medium">No categories yet</p>
                      <p className="text-sm mt-1">Create your first category to start organizing courses</p>
                      <Button onClick={handleCreate} size="sm" className="mt-3 bg-blue-600 hover:bg-blue-700">
                        <Plus className="h-4 w-4 mr-1" /> Create Category
                      </Button>
                    </div>
                  ) : (
                    <div className="py-2">
                      {categories.map((category) => (
                        <CategoryTreeItem
                          key={category.id}
                          category={category}
                          onEdit={handleEdit}
                          onDelete={handleDeleteRequest}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Table View (Desktop) */}
              {viewMode === 'table' && (
                <>
                  <div className="hidden md:block overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-gray-50">
                        <TableRow>
                          <TableHead className="font-semibold w-[35%]">Category</TableHead>
                          <TableHead className="font-semibold">Slug</TableHead>
                          <TableHead className="font-semibold">Status</TableHead>
                          <TableHead className="font-semibold">Courses</TableHead>
                          <TableHead className="font-semibold">Order</TableHead>
                          <TableHead className="font-semibold text-right">Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {flatCategories.length === 0 ? (
                          <TableRow>
                            <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                              <FolderTree className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                              <p className="font-medium">No categories found</p>
                              <p className="text-sm mt-1">
                                {search || statusFilter ? 'Try adjusting your filters' : 'Get started by creating your first category'}
                              </p>
                              {!search && !statusFilter && (
                                <Button onClick={handleCreate} size="sm" className="mt-3 bg-blue-600 hover:bg-blue-700">
                                  <Plus className="h-4 w-4 mr-1" /> Create Category
                                </Button>
                              )}
                            </TableCell>
                          </TableRow>
                        ) : (
                          flatCategories.map((category) => (
                            <TableRow key={category.id} className="hover:bg-gray-50">
                              <TableCell>
                                <div className="flex items-center gap-3 min-w-0">
                                  <div className="h-8 w-8 rounded bg-blue-100 flex items-center justify-center shrink-0">
                                    <FolderTree className="h-4 w-4 text-blue-600" />
                                  </div>
                                  <div className="min-w-0">
                                    <p className="font-medium text-gray-900 truncate">{category.name}</p>
                                    {category.description && (
                                      <p className="text-sm text-gray-500 truncate max-w-xs">{category.description}</p>
                                    )}
                                  </div>
                                </div>
                              </TableCell>
                              <TableCell>
                                <code className="text-xs bg-gray-100 px-2 py-0.5 rounded">{category.slug}</code>
                              </TableCell>
                              <TableCell>{getActiveBadge(category.isActive)}</TableCell>
                              <TableCell>
                                <div className="flex items-center gap-1 text-sm">
                                  <BookOpen className="h-3.5 w-3.5 text-gray-400" />
                                  {category.courseCount ?? 0}
                                </div>
                              </TableCell>
                              <TableCell className="text-sm text-gray-600">{category.order}</TableCell>
                              <TableCell className="text-right">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-40">
                                    <DropdownMenuItem onClick={() => handleEdit(category)}>
                                      <Edit className="h-4 w-4 mr-2" /> Edit
                                    </DropdownMenuItem>
                                    <DropdownMenuItem asChild>
                                      <Link href={`/dashboard/courses/categories/${category.id}/courses`}>
                                        <BookOpen className="h-4 w-4 mr-2" /> View Courses
                                      </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem
                                      onClick={() => handleDeleteRequest(category)}
                                      className="text-red-600 focus:text-red-700 focus:bg-red-50"
                                      disabled={deletingId === category.id}
                                    >
                                      <Trash className="h-4 w-4 mr-2" /> Delete
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              </TableCell>
                            </TableRow>
                          ))
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Table View (Mobile Cards) */}
                  <div className="md:hidden space-y-3">
                    {flatCategories.length === 0 ? (
                      <div className="text-center py-10 text-gray-500">
                        <FolderTree className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                        <p className="font-medium">No categories found</p>
                      </div>
                    ) : (
                      flatCategories.map((category) => (
                        <Card key={category.id} className="overflow-hidden">
                          <CardContent className="p-4">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex-1 min-w-0">
                                <h3 className="font-medium text-gray-900 truncate">{category.name}</h3>
                                <code className="text-xs text-gray-500">{category.slug}</code>
                              </div>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0">
                                    <MoreVertical className="h-4 w-4" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onClick={() => handleEdit(category)}>
                                    <Edit className="h-4 w-4 mr-2" />Edit
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem onClick={() => handleDeleteRequest(category)} className="text-red-600">
                                    <Trash className="h-4 w-4 mr-2" />Delete
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                            <div className="grid grid-cols-3 gap-2 text-sm">
                              <div><p className="text-gray-500 text-xs">Status</p>{getActiveBadge(category.isActive)}</div>
                              <div><p className="text-gray-500 text-xs">Courses</p><p>{category.courseCount ?? 0}</p></div>
                              <div><p className="text-gray-500 text-xs">Order</p><p>{category.order}</p></div>
                            </div>
                          </CardContent>
                        </Card>
                      ))
                    )}
                  </div>

                  {/* Pagination (Table view only) */}
                  {totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4 pt-4 border-t">
                      <p className="text-sm text-gray-500">
                        Page {page} of {totalPages} · {total} total
                      </p>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                          Previous
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Create/Edit Dialog */}
      <CategoryFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        category={editingCategory}
        parentCategories={parentOptions}
        onSuccess={fetchCategories}
      />

      {/* Delete Confirmation Dialog */}
      <Dialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Category</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete "{categoryToDelete?.name}"? This action cannot be undone.
              {categoryToDelete && (categoryToDelete as any).children?.length > 0 && (
                <span className="block mt-2 text-red-600 font-medium">
                  This category has subcategories. Remove them first.
                </span>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialogOpen(false)}>Cancel</Button>
            <Button
              onClick={handleDeleteConfirm}
              className="bg-red-600 hover:bg-red-700 text-white"
              disabled={deletingId === categoryToDelete?.id}
            >
              {deletingId === categoryToDelete?.id ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule, CreateModuleDto, ModuleType } from '@/lib/services/modules.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/system/textarea'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/system/dialog'
import {
  ArrowLeft, Plus, Trash, Edit, RefreshCw, BookOpen,
  GripVertical, Eye, EyeOff, MoreVertical, Loader2,
  Clock, ClipboardList, FileText, AlertCircle, ChevronRight,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/system/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDuration(minutes?: number) {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const MODULE_TYPE_OPTIONS = [
  { value: ModuleType.CONTENT,    label: 'Content',    color: 'bg-blue-50 text-blue-700' },
  { value: ModuleType.EXAM,       label: 'Exam',       color: 'bg-red-50 text-red-700' },
  { value: ModuleType.ASSIGNMENT, label: 'Assignment', color: 'bg-orange-50 text-orange-700' },
  { value: ModuleType.PRACTICE,   label: 'Practice',   color: 'bg-green-50 text-green-700' },
  { value: ModuleType.PROJECT,    label: 'Project',    color: 'bg-purple-50 text-purple-700' },
]

function getTypeColor(type?: string) {
  return MODULE_TYPE_OPTIONS.find(o => o.value === type)?.color ?? 'bg-gray-100 text-gray-600'
}

// ── Module Form ────────────────────────────────────────────────────────────

interface ModuleFormProps {
  courseId: string
  initial?: Partial<CourseModule>
  onSave: (dto: CreateModuleDto | Partial<CourseModule>) => Promise<void>
  onCancel: () => void
  saving: boolean
}

function ModuleForm({ courseId, initial, onSave, onCancel, saving }: ModuleFormProps) {
  const [title, setTitle]                   = useState(initial?.title ?? '')
  const [description, setDescription]       = useState(initial?.description ?? '')
  const [type, setType]                     = useState<ModuleType | ''>(initial?.type ?? '')
  const [duration, setDuration]             = useState(initial?.duration?.toString() ?? '')
  const [isOptional, setIsOptional]         = useState(initial?.isOptional ?? false)
  const [unlockAfterDays, setUnlockAfterDays] = useState(initial?.unlockAfterDays?.toString() ?? '')
  const [errors, setErrors]                 = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (title.trim().length < 3) e.title = 'Title must be at least 3 characters'
    if (duration && (isNaN(Number(duration)) || Number(duration) < 0))
      e.duration = 'Must be a positive number'
    if (unlockAfterDays && (isNaN(Number(unlockAfterDays)) || Number(unlockAfterDays) < 0))
      e.unlockAfterDays = 'Must be a positive number'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSave({
      title: title.trim(),
      courseId,
      description: description.trim() || undefined,
      type: type || undefined,
      duration: duration ? Number(duration) : undefined,
      isOptional,
      unlockAfterDays: unlockAfterDays ? Number(unlockAfterDays) : undefined,
    })
  }

  return (
    <div className="space-y-4">

      {/* Title */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">
          Title <span className="text-red-500">*</span>
        </Label>
        <Input
          placeholder="e.g. Introduction to the Course"
          value={title}
          onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: '' })) }}
          className={errors.title ? 'border-red-400' : ''}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description</Label>
        <Textarea
          placeholder="Brief description of what this module covers..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          className="resize-none text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        {/* Type */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Module Type</Label>
          <Select value={type} onValueChange={v => setType(v as ModuleType)}>
            <SelectTrigger>
              <SelectValue placeholder="Select type" />
            </SelectTrigger>
            <SelectContent>
              {MODULE_TYPE_OPTIONS.map(o => (
                <SelectItem key={o.value} value={o.value}>
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium mr-2 ${o.color}`}>
                    {o.label}
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Duration */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Duration (minutes)</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="e.g. 60"
              value={duration}
              onChange={e => { setDuration(e.target.value); if (errors.duration) setErrors(p => ({ ...p, duration: '' })) }}
              className={`pl-9 ${errors.duration ? 'border-red-400' : ''}`}
              type="number"
              min={0}
            />
          </div>
          {errors.duration && <p className="text-xs text-red-500">{errors.duration}</p>}
        </div>

        {/* Unlock after days */}
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Unlock After (days)</Label>
          <Input
            placeholder="Leave blank to unlock immediately"
            value={unlockAfterDays}
            onChange={e => { setUnlockAfterDays(e.target.value); if (errors.unlockAfterDays) setErrors(p => ({ ...p, unlockAfterDays: '' })) }}
            className={errors.unlockAfterDays ? 'border-red-400' : ''}
            type="number"
            min={0}
          />
          {errors.unlockAfterDays && <p className="text-xs text-red-500">{errors.unlockAfterDays}</p>}
        </div>

      </div>

      {/* Optional toggle */}
      <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
        <div>
          <p className="text-sm font-medium text-gray-800">Optional module</p>
          <p className="text-xs text-gray-500">Students can skip this module without affecting completion</p>
        </div>
        <Switch checked={isOptional} onCheckedChange={setIsOptional} />
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-2">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" />Saving…</>
            : initial?.id ? 'Update Module' : 'Create Module'}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CourseModulesPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]           = useState<Course | null>(null)
  const [modules, setModules]         = useState<CourseModule[]>([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [retryCount, setRetryCount]   = useState(0)

  // Dialog state
  const [createOpen, setCreateOpen]   = useState(false)
  const [editModule, setEditModule]   = useState<CourseModule | null>(null)
  const [saving, setSaving]           = useState(false)
  const [deletingId, setDeletingId]   = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, modulesData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        modulesService.getCourseModules(courseId, activeOrg.id),
      ])
      setCourse(courseData)
      setModules(Array.isArray(modulesData) ? modulesData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, retryCount])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleCreate = async (dto: any) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await modulesService.create(activeOrg.id, { ...dto, courseId })
      toast({ title: 'Module created' })
      setCreateOpen(false)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to create module',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (dto: any) => {
    if (!activeOrg?.id || !editModule) return
    setSaving(true)
    try {
      await modulesService.update(editModule.id, activeOrg.id, { id: editModule.id, ...dto })
      toast({ title: 'Module updated' })
      setEditModule(null)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to update module',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (moduleId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this module and all its content? This cannot be undone.')) return
    setDeletingId(moduleId)
    try {
      await modulesService.remove(moduleId, activeOrg.id)
      toast({ title: 'Module deleted' })
      fetchData()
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

  const handlePublishToggle = async (module: CourseModule) => {
    if (!activeOrg?.id) return
    try {
      if (module.isPublished) {
        await modulesService.unpublish(module.id, activeOrg.id)
        toast({ title: 'Module unpublished' })
      } else {
        await modulesService.publish(module.id, activeOrg.id)
        toast({ title: 'Module published' })
      }
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    }
  }

  // ── Loading ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-5 w-64" />
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  const publishedCount = modules.filter(m => m.isPublished).length

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <Link href={`/dashboard/courses/${courseId}`}>
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> {course?.title ?? 'Course'}
          </Button>
        </Link>
        <div className="hidden sm:block h-5 w-px bg-gray-200" />
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">Modules</h1>
          <p className="text-sm text-gray-500">
            {modules.length} module{modules.length !== 1 ? 's' : ''} · {publishedCount} published
          </p>
        </div>
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
          onClick={() => setCreateOpen(true)}
        >
          <Plus className="h-4 w-4 mr-1" /> Add Module
        </Button>
      </div>

      {/* Info banner */}
      {modules.length > 0 && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-700">
          <GripVertical className="h-4 w-4 shrink-0" />
          Drag modules to reorder them. Changes to order are reflected immediately for students.
        </div>
      )}

      {/* Module List */}
      {modules.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
          <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-600">No modules yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">
            Modules group related lessons together. Start by adding your first module.
          </p>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1" /> Create First Module
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {modules.map((module) => (
            <Card key={module.id} className="border shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <div className="flex items-start gap-3 p-4">

                  {/* Drag handle + order */}
                  <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                    <GripVertical className="h-4 w-4 text-gray-300 cursor-grab" />
                    <span className="text-xs font-bold text-gray-400">{module.order}</span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-gray-900 text-sm">{module.title}</h3>
                      {module.type && (
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${getTypeColor(module.type)}`}>
                          {module.type.charAt(0) + module.type.slice(1).toLowerCase()}
                        </span>
                      )}
                      {module.isPublished ? (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">Published</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">Draft</Badge>
                      )}
                      {module.isOptional && (
                        <Badge variant="outline" className="text-xs bg-gray-100 text-gray-500">Optional</Badge>
                      )}
                    </div>

                    {module.description && (
                      <p className="text-xs text-gray-500 mb-2 line-clamp-2">{module.description}</p>
                    )}

                    {/* Meta */}
                    <div className="flex items-center gap-3 text-xs text-gray-400 flex-wrap">
                      <span className="flex items-center gap-1">
                        <BookOpen className="h-3 w-3" />
                        {module.lessonCount ?? 0} lesson{(module.lessonCount ?? 0) !== 1 ? 's' : ''}
                      </span>
                      {(module.assignmentCount ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <ClipboardList className="h-3 w-3" />
                          {module.assignmentCount} assignment{module.assignmentCount !== 1 ? 's' : ''}
                        </span>
                      )}
                      {(module.quizCount ?? 0) > 0 && (
                        <span className="flex items-center gap-1">
                          <FileText className="h-3 w-3" />
                          {module.quizCount} quiz{module.quizCount !== 1 ? 'zes' : ''}
                        </span>
                      )}
                      {module.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDuration(module.duration)}
                        </span>
                      )}
                      {module.unlockAfterDays && (
                        <span className="text-amber-600">
                          Unlocks after {module.unlockAfterDays} days
                        </span>
                      )}
                    </div>

                    {/* Progress bar (if has lessons) */}
                    {(module.totalLessons ?? 0) > 0 && (
                      <div className="mt-2 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full"
                            style={{ width: `${module.progress ?? 0}%` }}
                          />
                        </div>
                        <span className="text-xs text-gray-400 shrink-0">{module.progress ?? 0}%</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1 shrink-0">
                    <Link href={`/dashboard/courses/${courseId}/modules/${module.id}/lessons`}>
                      <Button variant="ghost" size="sm" className="h-8 text-xs gap-1 hidden sm:flex">
                        Lessons <ChevronRight className="h-3 w-3" />
                      </Button>
                    </Link>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/courses/${courseId}/modules/${module.id}/lessons`}>
                            <BookOpen className="h-4 w-4 mr-2" /> Manage Lessons
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setEditModule(module)}
                          className="cursor-pointer"
                        >
                          <Edit className="h-4 w-4 mr-2" /> Edit Module
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => handlePublishToggle(module)}
                          className="cursor-pointer"
                        >
                          {module.isPublished
                            ? <><EyeOff className="h-4 w-4 mr-2" /> Unpublish</>
                            : <><Eye className="h-4 w-4 mr-2" /> Publish</>}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDelete(module.id)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                          disabled={deletingId === module.id}
                        >
                          {deletingId === module.id
                            ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            : <Trash className="h-4 w-4 mr-2" />}
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Create Dialog ────────────────────────────────────────────────── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Module</DialogTitle>
            <DialogDescription>
              Create a new module for <span className="font-medium">{course?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <ModuleForm
            courseId={courseId}
            onSave={handleCreate}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ──────────────────────────────────────────────────── */}
      <Dialog open={!!editModule} onOpenChange={open => { if (!open) setEditModule(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Module</DialogTitle>
            <DialogDescription>Update the module details below.</DialogDescription>
          </DialogHeader>
          {editModule && (
            <ModuleForm
              courseId={courseId}
              initial={editModule}
              onSave={handleUpdate}
              onCancel={() => setEditModule(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
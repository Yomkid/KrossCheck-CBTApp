'use client'

import { useState, useEffect, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseStatus, CourseLevel, CourseInstructor } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  ArrowLeft, Edit, BookOpen, Users, Star, Clock,
  MoreVertical, Plus, Trash, RefreshCw, Eye, EyeOff,
  BarChart2, Copy, Lock, Unlock, GripVertical,
  FileText, Layers, Shield, UserCog, GraduationCap,
  MessageSquare,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Tabs, TabsContent, TabsList, TabsTrigger,
} from '@/components/ui/tabs'
import { CourseReviews } from '@/components/elearning/CourseReviews'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: CourseStatus) {
  const map: Record<string, { label: string; className: string }> = {
    DRAFT: { label: 'Draft', className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
    PUBLISHED: { label: 'Published', className: 'bg-green-50 text-green-700 border-green-200' },
    ARCHIVED: { label: 'Archived', className: 'bg-gray-50 text-gray-700 border-gray-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function getLevelBadge(level?: CourseLevel) {
  if (!level) return null
  const map: Record<string, string> = {
    BEGINNER: 'bg-blue-50 text-blue-700 border-blue-200',
    INTERMEDIATE: 'bg-purple-50 text-purple-700 border-purple-200',
    ADVANCED: 'bg-orange-50 text-orange-700 border-orange-200',
    EXPERT: 'bg-red-50 text-red-700 border-red-200',
  }
  return (
    <Badge variant="outline" className={`text-xs ${map[level] ?? ''}`}>
      {level.charAt(0) + level.slice(1).toLowerCase()}
    </Badge>
  )
}

function formatDuration(minutes?: number) {
  if (!minutes) return '—'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function formatPrice(price?: number) {
  if (price === undefined || price === null || price === 0) return 'Free'
  return `₦${Number(price).toLocaleString()}`
}

function getModuleTypeBadge(type?: string) {
  if (!type) return null
  const map: Record<string, string> = {
    CONTENT: 'bg-blue-50 text-blue-700',
    EXAM: 'bg-red-50 text-red-700',
    ASSIGNMENT: 'bg-orange-50 text-orange-700',
    PRACTICE: 'bg-green-50 text-green-700',
    PROJECT: 'bg-purple-50 text-purple-700',
  }
  return (
    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${map[type] ?? 'bg-gray-100 text-gray-600'}`}>
      {type.charAt(0) + type.slice(1).toLowerCase()}
    </span>
  )
}

function getRoleIcon(roleName: string) {
  switch (roleName) {
    case 'CREATOR':
      return <Shield className="h-4 w-4 text-purple-600" />
    case 'INSTRUCTOR':
      return <GraduationCap className="h-4 w-4 text-blue-600" />
    case 'TEACHING_ASSISTANT':
      return <MessageSquare className="h-4 w-4 text-green-600" />
    case 'REVIEWER':
      return <Eye className="h-4 w-4 text-orange-600" />
    default:
      return <UserCog className="h-4 w-4 text-gray-600" />
  }
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub }: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4 flex items-center gap-4">
        <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0">
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
          {sub && <p className="text-xs text-gray-400">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Module Row ─────────────────────────────────────────────────────────────

function ModuleRow({
  module,
  courseId,
  orgId,
  onPublishToggle,
  onDelete,
  deletingId,
}: {
  module: CourseModule
  courseId: string
  orgId: string
  onPublishToggle: (m: CourseModule) => void
  onDelete: (id: string) => void
  deletingId: string | null
}) {
  return (
    <div className="flex items-center gap-3 p-4 border rounded-xl bg-white hover:bg-gray-50/80 transition-colors group">
      <div className="text-gray-300 cursor-grab shrink-0">
        <GripVertical className="h-4 w-4" />
      </div>

      <div className="h-8 w-8 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-sm font-bold text-gray-500">
        {module.order}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="font-medium text-gray-900 text-sm truncate">{module.title}</p>
          {getModuleTypeBadge(module.type)}
          {!module.isPublished && (
            <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">Draft</Badge>
          )}
          {module.isOptional && (
            <Badge variant="outline" className="text-xs bg-gray-100 text-gray-500">Optional</Badge>
          )}
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <BookOpen className="h-3 w-3" />{module.lessonCount ?? 0} lessons
          </span>
          {(module.assignmentCount ?? 0) > 0 && (
            <span className="flex items-center gap-1">
              <FileText className="h-3 w-3" />{module.assignmentCount} assignments
            </span>
          )}
          {module.duration && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />{formatDuration(module.duration)}
            </span>
          )}
        </div>
      </div>

      {/* Progress bar */}
      {module.totalLessons > 0 && (
        <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
          <span className="text-xs text-gray-500">{module.progress ?? 0}%</span>
          <div className="w-20 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div
              className="h-full bg-blue-500 rounded-full transition-all"
              style={{ width: `${module.progress ?? 0}%` }}
            />
          </div>
        </div>
      )}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          >
            <MoreVertical className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/courses/${courseId}/modules/${module.id}`}>
              <Eye className="h-4 w-4 mr-2" /> View Module
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/courses/${courseId}/modules/${module.id}/edit`}>
              <Edit className="h-4 w-4 mr-2" /> Edit
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <Link href={`/dashboard/courses/${courseId}/modules/${module.id}/lessons`}>
              <BookOpen className="h-4 w-4 mr-2" /> Manage Lessons
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => onPublishToggle(module)} className="cursor-pointer">
            {module.isPublished
              ? <><EyeOff className="h-4 w-4 mr-2" /> Unpublish</>
              : <><Eye className="h-4 w-4 mr-2" /> Publish</>}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => onDelete(module.id)}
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
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<CourseModule[]>([])
  const [instructors, setInstructors] = useState<CourseInstructor[]>([])
  const [loading, setLoading] = useState(true)
  const [modulesLoading, setModulesLoading] = useState(true)
  const [instructorsLoading, setInstructorsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [deletingModuleId, setDeletingModuleId] = useState<string | null>(null)
  const [publishing, setPublishing] = useState(false)

  // ── Fetch ────────────────────────────────────────────────────────────────

  const fetchCourse = async () => {
    if (!activeOrg?.id || !courseId) return
    setLoading(true)
    setError(null)
    try {
      const data = await coursesService.getOne(courseId, activeOrg.id)
      setCourse(data)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load course')
    } finally {
      setLoading(false)
    }
  }

  const fetchModules = async () => {
    if (!activeOrg?.id || !courseId) return
    setModulesLoading(true)
    try {
      const data = await modulesService.getCourseModules(courseId, activeOrg.id)
      setModules(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error('Failed to load modules:', err)
    } finally {
      setModulesLoading(false)
    }
  }

  const fetchInstructors = useCallback(async () => {
    if (!activeOrg?.id || !courseId) return
    setInstructorsLoading(true)
    try {
      const data = await coursesService.getCourseInstructors(courseId, activeOrg.id)
      setInstructors(data)
    } catch (err: any) {
      console.error('Failed to load instructors:', err)
    } finally {
      setInstructorsLoading(false)
    }
  }, [activeOrg?.id, courseId])

  useEffect(() => {
    fetchCourse()
    fetchModules()
    fetchInstructors()
  }, [activeOrg?.id, courseId, fetchInstructors])

  // ── Handlers ─────────────────────────────────────────────────────────────

  const handlePublishToggle = async () => {
    if (!activeOrg?.id || !course) return
    setPublishing(true)
    try {
      if (course.status !== CourseStatus.PUBLISHED) {
        await coursesService.publish(course.id, activeOrg.id)
        toast({ title: 'Course published' })
      } else {
        await coursesService.update(course.id, activeOrg.id, { status: CourseStatus.DRAFT })
        toast({ title: 'Course moved to draft' })
      }
      fetchCourse()
    } catch (err: any) {
      toast({
        title: 'Failed to update status',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setPublishing(false)
    }
  }

  const handleDeleteCourse = async () => {
    if (!activeOrg?.id || !course) return
    if (!confirm('Delete this course? This cannot be undone.')) return
    try {
      await coursesService.remove(course.id, activeOrg.id)
      toast({ title: 'Course deleted' })
      router.push('/dashboard/courses')
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    }
  }

  const handleModulePublishToggle = async (module: CourseModule) => {
    if (!activeOrg?.id) return
    try {
      if (module.isPublished) {
        await modulesService.unpublish(module.id, activeOrg.id)
        toast({ title: 'Module unpublished' })
      } else {
        await modulesService.publish(module.id, activeOrg.id)
        toast({ title: 'Module published' })
      }
      fetchModules()
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    }
  }

  const handleDeleteModule = async (moduleId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this module and all its lessons? This cannot be undone.')) return
    setDeletingModuleId(moduleId)
    try {
      await modulesService.remove(moduleId, activeOrg.id)
      toast({ title: 'Module deleted' })
      fetchModules()
    } catch (err: any) {
      toast({
        title: 'Delete failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setDeletingModuleId(null)
    }
  }

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase()
  }

  // ── Loading ───────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <p className="text-red-700 font-medium mb-4">{error || 'Course not found'}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={fetchCourse} variant="outline" className="border-red-300 text-red-700">
              <RefreshCw className="h-4 w-4 mr-2" /> Retry
            </Button>
            <Link href="/dashboard/courses">
              <Button variant="ghost">← Back to Courses</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const publishedModules = modules.filter(m => m.isPublished).length
  const totalLessons = modules.reduce((sum, m) => sum + (m.lessonCount ?? 0), 0)

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start gap-4">
        <Link href="/dashboard/courses">
          <Button variant="ghost" size="sm" className="gap-2 shrink-0">
            <ArrowLeft className="h-4 w-4" /> Courses
          </Button>
        </Link>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold text-gray-900 truncate">{course.title}</h1>
            {getStatusBadge(course.status)}
            {getLevelBadge(course.level)}
            {course.isFeatured && (
              <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                <Star className="h-3 w-3 mr-1 fill-yellow-400 text-yellow-400" /> Featured
              </Badge>
            )}
            {course.isPrivate && (
              <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600">
                <Lock className="h-3 w-3 mr-1" /> Private
              </Badge>
            )}
          </div>
          {course.description && (
            <p className="text-sm text-gray-500 mt-1 line-clamp-2">{course.description}</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={handlePublishToggle}
            disabled={publishing}
            className={course.status === CourseStatus.PUBLISHED
              ? 'border-yellow-300 text-yellow-700 hover:bg-yellow-50'
              : 'border-green-300 text-green-700 hover:bg-green-50'}
          >
            {publishing
              ? <RefreshCw className="h-4 w-4 animate-spin" />
              : course.status === CourseStatus.PUBLISHED
                ? <><EyeOff className="h-4 w-4 mr-1" /> Unpublish</>
                : <><Eye className="h-4 w-4 mr-1" /> Publish</>}
          </Button>

          <Link href={`/dashboard/courses/${course.id}/edit`}>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
              <Edit className="h-4 w-4 mr-1" /> Edit
            </Button>
          </Link>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 w-9 p-0">
                <MoreVertical className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-44">
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/courses/${course.id}/statistics`}>
                  <BarChart2 className="h-4 w-4 mr-2" /> Statistics
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={async () => {
                  if (!activeOrg?.id) return
                  try {
                    const copy = await coursesService.duplicate(course.id, activeOrg.id)
                    toast({ title: 'Course duplicated' })
                    router.push(`/dashboard/courses/${copy.id}`)
                  } catch (err: any) {
                    toast({ title: 'Duplicate failed', description: err.message, variant: 'destructive' })
                  }
                }}
              >
                <Copy className="h-4 w-4 mr-2" /> Duplicate
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={handleDeleteCourse}
                className="text-red-600 focus:text-red-700 focus:bg-red-50"
              >
                <Trash className="h-4 w-4 mr-2" /> Delete Course
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard
          icon={<Users className="h-5 w-5 text-blue-600" />}
          label="Enrolled"
          value={course.currentEnrollments ?? 0}
          sub={course.enrollmentLimit ? `of ${course.enrollmentLimit} limit` : 'no limit'}
        />
        <StatCard
          icon={<BookOpen className="h-5 w-5 text-blue-600" />}
          label="Modules"
          value={modules.length}
          sub={`${publishedModules} published`}
        />
        <StatCard
          icon={<Layers className="h-5 w-5 text-blue-600" />}
          label="Lessons"
          value={totalLessons}
          sub={formatDuration(course.duration)}
        />
        <StatCard
          icon={<Star className="h-5 w-5 text-blue-600" />}
          label="Rating"
          value={course.averageRating ? course.averageRating.toFixed(1) : '—'}
          sub={`${course.totalReviews ?? 0} reviews`}
        />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="modules">
        <TabsList className="bg-gray-100 p-1">
          <TabsTrigger value="modules" className="text-sm">Modules</TabsTrigger>
          <TabsTrigger value="details" className="text-sm">Details</TabsTrigger>
          <TabsTrigger value="instructors" className="text-sm">Instructors</TabsTrigger>
          {/* // Add to TabsList */}
          <TabsTrigger value="reviews" className="text-sm">
            <Star className="h-4 w-4 mr-1" /> Reviews ({course.totalReviews ?? 0})
          </TabsTrigger>
        </TabsList>

        {/* ── Modules Tab ─────────────────────────────────────────────── */}
        <TabsContent value="modules" className="mt-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm text-gray-500">
              {modules.length} module{modules.length !== 1 ? 's' : ''} · {totalLessons} lessons total
            </p>
            <Link href={`/dashboard/courses/${course.id}/modules/create`}>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700">
                <Plus className="h-4 w-4 mr-1" /> Add Module
              </Button>
            </Link>
          </div>

          {modulesLoading && (
            <div className="space-y-3">
              {[...Array(3)].map((_, i) => (
                <Skeleton key={i} className="h-20 rounded-xl" />
              ))}
            </div>
          )}

          {!modulesLoading && modules.length === 0 && (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
              <BookOpen className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600">No modules yet</p>
              <p className="text-sm text-gray-400 mt-1">Add your first module to start building the course</p>
              <Link href={`/dashboard/courses/${course.id}/modules/create`}>
                <Button size="sm" className="mt-4 bg-blue-600 hover:bg-blue-700">
                  <Plus className="h-4 w-4 mr-1" /> Add First Module
                </Button>
              </Link>
            </div>
          )}

          {!modulesLoading && modules.length > 0 && (
            <div className="space-y-2">
              {modules.map((module) => (
                <ModuleRow
                  key={module.id}
                  module={module}
                  courseId={course.id}
                  orgId={activeOrg!.id}
                  onPublishToggle={handleModulePublishToggle}
                  onDelete={handleDeleteModule}
                  deletingId={deletingModuleId}
                />
              ))}
            </div>
          )}
        </TabsContent>

        {/* ── Details Tab ─────────────────────────────────────────────── */}
        <TabsContent value="details" className="mt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Course Info</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                {[
                  { label: 'Price', value: formatPrice(course.price) },
                  { label: 'Duration', value: formatDuration(course.duration) },
                  { label: 'Level', value: course.level ?? '—' },
                  { label: 'Access', value: course.accessDuration ? `${course.accessDuration} days` : 'Unlimited' },
                  { label: 'Published', value: course.publishedAt ? new Date(course.publishedAt).toLocaleDateString() : '—' },
                  { label: 'Created', value: new Date(course.createdAt).toLocaleDateString() },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                    <span className="text-gray-500">{label}</span>
                    <span className="font-medium text-gray-800">{value}</span>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">Categories & Tags</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-xs text-gray-500 mb-2">Categories</p>
                  {(course.categories?.length ?? 0) > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {course.categories.map((c) => (
                        <Badge key={c.id} variant="outline" className="text-xs">{c.name}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No categories assigned</p>
                  )}
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-2">Tags</p>
                  {(course.tags?.length ?? 0) > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {course.tags.map((t) => (
                        <Badge key={t.id} variant="secondary" className="text-xs">{t.name}</Badge>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-400">No tags assigned</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* ── Instructors Tab ──────────────────────────────────────────── */}
        <TabsContent value="instructors" className="mt-4">
          <Card className="border-0 shadow-sm">
            <CardHeader className="flex flex-row items-center justify-between pb-3">
              <div>
                <CardTitle className="text-sm font-semibold">Course Team</CardTitle>
                <CardDescription className="text-xs">
                  {instructors.length} instructor{instructors.length !== 1 ? 's' : ''} assigned
                </CardDescription>
              </div>
              <Link href={`/dashboard/courses/${course.id}/instructors`}>
                <Button size="sm" variant="outline">
                  <Users className="h-4 w-4 mr-1" /> Manage Team
                </Button>
              </Link>
            </CardHeader>
            <CardContent>
              {instructorsLoading ? (
                <div className="space-y-3">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-16 rounded-lg" />
                  ))}
                </div>
              ) : instructors.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                  <p className="text-sm">No instructors assigned</p>
                  <p className="text-xs mt-1">Add instructors to help manage this course</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {instructors.map((instructor) => (
                    <div key={instructor.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-gray-50 transition-colors">
                      <Avatar className="h-10 w-10">
                        <AvatarImage src={instructor.user?.avatar} />
                        <AvatarFallback>
                          {getInitials(instructor.user?.firstName || '', instructor.user?.lastName || '')}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          {instructor.user?.firstName} {instructor.user?.lastName}
                        </p>
                        <p className="text-xs text-gray-500 truncate">{instructor.user?.email}</p>
                      </div>
                      <Badge variant="outline" className="text-xs shrink-0 flex items-center gap-1">
                        {getRoleIcon(instructor.roleName)}
                        {instructor.roleName}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* // Add to your tabs */}
        <TabsContent value="reviews" className="mt-4">
          <CourseReviews
            courseId={course.id}
            orgId={activeOrg!.id}
            isEnrolled={course.currentEnrollments > 0}
          />
        </TabsContent>


      </Tabs>
    </div>
  )
}
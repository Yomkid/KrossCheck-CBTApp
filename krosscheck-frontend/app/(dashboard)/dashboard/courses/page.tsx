'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseStatus, CourseLevel, CourseFilterDto } from '@/lib/services/courses.service'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Trash, Edit, RefreshCw, Search, Plus, AlertCircle,
  MoreVertical, Eye, Filter, X, BookOpen, Users,
  Star, Clock, Copy, BarChart2,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: CourseStatus) {
  switch (status) {
    case CourseStatus.DRAFT:
      return <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200 text-xs">Draft</Badge>
    case CourseStatus.PUBLISHED:
      return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">Published</Badge>
    case CourseStatus.ARCHIVED:
      return <Badge variant="outline" className="bg-gray-50 text-gray-700 border-gray-200 text-xs">Archived</Badge>
    default:
      return <Badge variant="outline" className="text-xs">{status}</Badge>
  }
}

function getLevelBadge(level?: CourseLevel) {
  if (!level) return null
  const map: Record<CourseLevel, { label: string; className: string }> = {
    [CourseLevel.BEGINNER]:     { label: 'Beginner',     className: 'bg-blue-50 text-blue-700 border-blue-200' },
    [CourseLevel.INTERMEDIATE]: { label: 'Intermediate', className: 'bg-purple-50 text-purple-700 border-purple-200' },
    [CourseLevel.ADVANCED]:     { label: 'Advanced',     className: 'bg-orange-50 text-orange-700 border-orange-200' },
    [CourseLevel.EXPERT]:       { label: 'Expert',       className: 'bg-red-50 text-red-700 border-red-200' },
  }
  const { label, className } = map[level]
  return <Badge variant="outline" className={`text-xs ${className}`}>{label}</Badge>
}

function formatPrice(price?: number) {
  if (price === undefined || price === null) return 'Free'
  if (price === 0) return 'Free'
  return `₦${Number(price).toLocaleString()}`
}

function formatDuration(minutes?: number) {
  if (!minutes) return '—'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CoursesListPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [level, setLevel] = useState('')
  const [page, setPage] = useState(1)
  const pageSize = 10
  const [total, setTotal] = useState(0)
  const [retryCount, setRetryCount] = useState(0)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null)
  const [showFilters, setShowFilters] = useState(false)

  const fetchCourses = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      const query: CourseFilterDto = {
        search: search || undefined,
        status: status || undefined,
        level: level || undefined,
        page,
        limit: pageSize,
      }
      const data = await coursesService.list(activeOrg.id, query)
      // handle both {items, total} and {data, meta} shapes gracefully
      const items = data.items ?? (data as any).data ?? []
      const totalCount = data.total ?? (data as any).meta?.total ?? 0
      setCourses(items)
      setTotal(totalCount)
    } catch (err: any) {
      console.error(err)
      setError(err.message || 'Failed to load courses')
      toast({ title: 'Error loading courses', description: err.message || 'Please try again', variant: 'destructive' })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCourses()
  }, [activeOrg?.id, search, status, level, page, retryCount])

  const handleDelete = async (courseId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this course? This cannot be undone.')) return
    setDeletingId(courseId)
    try {
      await coursesService.remove(courseId, activeOrg.id)
      toast({ title: 'Course deleted' })
      fetchCourses()
    } catch (err: any) {
      toast({ title: 'Delete failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setDeletingId(null)
    }
  }

  const handlePublishToggle = async (course: Course) => {
    if (!activeOrg?.id) return
    try {
      if (course.status !== CourseStatus.PUBLISHED) {
        await coursesService.publish(course.id, activeOrg.id)
        toast({ title: 'Course published' })
      } else {
        await coursesService.update(course.id, activeOrg.id, { status: CourseStatus.DRAFT })
        toast({ title: 'Course moved to draft' })
      }
      fetchCourses()
    } catch (err: any) {
      toast({ title: 'Failed to update status', description: err.response?.data?.message || err.message, variant: 'destructive' })
    }
  }

  const handleDuplicate = async (courseId: string) => {
    if (!activeOrg?.id) return
    setDuplicatingId(courseId)
    try {
      await coursesService.duplicate(courseId, activeOrg.id)
      toast({ title: 'Course duplicated', description: 'A copy has been created as a draft.' })
      fetchCourses()
    } catch (err: any) {
      toast({ title: 'Duplicate failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setDuplicatingId(null)
    }
  }

  const totalPages = Math.ceil(total / pageSize) || 1
  const activeFiltersCount = [status, level].filter(Boolean).length

  return (
    <div className="p-3 sm:p-4 md:p-6 space-y-4 md:space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Courses</h1>
          <p className="text-gray-600 text-sm sm:text-base mt-1">Manage your e-learning course catalogue</p>
        </div>
        <Link href="/dashboard/courses/create">
          <Button className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto">
            <Plus className="h-4 w-4 mr-2" />
            New Course
          </Button>
        </Link>
      </div>

      {/* Main Card */}
      <Card className="border-0 sm:border-0 shadow-none sm:shadow-none">
        <CardHeader className="pb-3 px-3 sm:px-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg sm:text-xl">Course List</CardTitle>
                <CardDescription className="text-sm">{total} course{total !== 1 ? 's' : ''} found</CardDescription>
              </div>
            </div>

            {/* Search + Filter Bar */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search courses..."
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
                <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1) }}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={level} onValueChange={(v) => { setLevel(v); setPage(1) }}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="All levels" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All levels</SelectItem>
                    <SelectItem value="BEGINNER">Beginner</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                    <SelectItem value="ADVANCED">Advanced</SelectItem>
                    <SelectItem value="EXPERT">Expert</SelectItem>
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
                <Select value={status} onValueChange={(v) => { setStatus(v); setPage(1) }}>
                  <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value="DRAFT">Draft</SelectItem>
                    <SelectItem value="PUBLISHED">Published</SelectItem>
                    <SelectItem value="ARCHIVED">Archived</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={level} onValueChange={(v) => { setLevel(v); setPage(1) }}>
                  <SelectTrigger><SelectValue placeholder="All levels" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All levels</SelectItem>
                    <SelectItem value="BEGINNER">Beginner</SelectItem>
                    <SelectItem value="INTERMEDIATE">Intermediate</SelectItem>
                    <SelectItem value="ADVANCED">Advanced</SelectItem>
                    <SelectItem value="EXPERT">Expert</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2 pt-1">
                  <Button variant="outline" className="flex-1" onClick={() => { setStatus(''); setLevel(''); setShowFilters(false) }}>Clear</Button>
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
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center space-x-3 p-3 border rounded-lg">
                  <Skeleton className="h-10 w-10 rounded" />
                  <div className="space-y-2 flex-1">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="bg-red-50 border border-red-200 p-6 rounded-lg text-center">
              <AlertCircle className="h-10 w-10 text-red-500 mx-auto mb-3" />
              <h3 className="font-medium text-red-800 mb-2">Failed to load courses</h3>
              <p className="text-sm text-red-600 mb-4">{error}</p>
              <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700 text-sm">
                <RefreshCw className="h-4 w-4 mr-2" /> Try Again
              </Button>
            </div>
          )}

          {/* Content */}
          {!loading && !error && (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <Table>
                  <TableHeader className="bg-gray-50">
                    <TableRow>
                      <TableHead className="font-semibold w-[30%]">Course</TableHead>
                      <TableHead className="font-semibold">Status</TableHead>
                      <TableHead className="font-semibold">Level</TableHead>
                      <TableHead className="font-semibold">Duration</TableHead>
                      <TableHead className="font-semibold">Price</TableHead>
                      <TableHead className="font-semibold">Enrolled</TableHead>
                      <TableHead className="font-semibold">Rating</TableHead>
                      <TableHead className="font-semibold text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {courses.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-12 text-gray-500">
                          <BookOpen className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                          <p className="font-medium">No courses found</p>
                          <p className="text-sm mt-1">
                            {search || status || level ? 'Try adjusting your filters' : 'Get started by creating your first course'}
                          </p>
                          {!search && !status && !level && (
                            <Link href="/dashboard/courses/create">
                              <Button size="sm" className="mt-3 bg-blue-600 hover:bg-blue-700">
                                <Plus className="h-4 w-4 mr-1" /> Create Course
                              </Button>
                            </Link>
                          )}
                        </TableCell>
                      </TableRow>
                    ) : (
                      courses.map((course) => (
                        <TableRow key={course.id} className="hover:bg-gray-50">
                          <TableCell className="max-w-0">
                            <div className="flex items-center gap-3 min-w-0">
                              {course.thumbnail ? (
                                <img src={course.thumbnail} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                              ) : (
                                <div className="h-10 w-10 rounded bg-blue-100 flex items-center justify-center shrink-0">
                                  <BookOpen className="h-5 w-5 text-blue-600" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-medium text-gray-900 truncate">{course.title}</p>
                                {course.description && (
                                  <p className="text-sm text-gray-500 truncate max-w-xs">{course.description}</p>
                                )}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(course.status)}</TableCell>
                          <TableCell>{getLevelBadge(course.level) ?? <span className="text-gray-400 text-sm">—</span>}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Clock className="h-3.5 w-3.5" />
                              {formatDuration(course.duration)}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm font-medium">{formatPrice(course.price)}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1 text-sm text-gray-600">
                              <Users className="h-3.5 w-3.5" />
                              {course.currentEnrollments ?? 0}
                            </div>
                          </TableCell>
                          <TableCell>
                            {course.averageRating ? (
                              <div className="flex items-center gap-1 text-sm text-gray-600">
                                <Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />
                                {course.averageRating.toFixed(1)}
                              </div>
                            ) : (
                              <span className="text-gray-400 text-sm">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                                  <MoreVertical className="h-4 w-4" />
                                  <span className="sr-only">Open menu</span>
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/courses/${course.id}`}>
                                    <Eye className="h-4 w-4 mr-2" /> View Course
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/courses/${course.id}/edit`}>
                                    <Edit className="h-4 w-4 mr-2" /> Edit Course
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/courses/${course.id}/modules`}>
                                    <BookOpen className="h-4 w-4 mr-2" /> Manage Modules
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem asChild>
                                  <Link href={`/dashboard/courses/${course.id}/statistics`}>
                                    <BarChart2 className="h-4 w-4 mr-2" /> Statistics
                                  </Link>
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handlePublishToggle(course)}
                                  className="cursor-pointer"
                                >
                                  <Eye className="h-4 w-4 mr-2" />
                                  {course.status === CourseStatus.PUBLISHED ? 'Unpublish' : 'Publish'}
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => handleDuplicate(course.id)}
                                  className="cursor-pointer"
                                  disabled={duplicatingId === course.id}
                                >
                                  {duplicatingId === course.id
                                    ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    : <Copy className="h-4 w-4 mr-2" />}
                                  Duplicate
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  onClick={() => handleDelete(course.id)}
                                  className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                                  disabled={deletingId === course.id}
                                >
                                  {deletingId === course.id
                                    ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                                    : <Trash className="h-4 w-4 mr-2" />}
                                  Delete Course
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

              {/* Mobile Cards */}
              <div className="md:hidden space-y-3">
                {courses.length === 0 ? (
                  <div className="text-center py-10 text-gray-500">
                    <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                    <p className="font-medium">No courses found</p>
                    <p className="text-sm mt-1">{search || status || level ? 'Try adjusting your filters' : 'Create your first course'}</p>
                  </div>
                ) : (
                  courses.map((course) => (
                    <Card key={course.id} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex justify-between items-start mb-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {course.thumbnail ? (
                              <img src={course.thumbnail} alt="" className="h-10 w-10 rounded object-cover shrink-0" />
                            ) : (
                              <div className="h-10 w-10 rounded bg-blue-100 flex items-center justify-center shrink-0">
                                <BookOpen className="h-5 w-5 text-blue-600" />
                              </div>
                            )}
                            <div className="min-w-0">
                              <h3 className="font-medium text-gray-900 truncate">{course.title}</h3>
                              {course.description && (
                                <p className="text-sm text-gray-500 truncate">{course.description}</p>
                              )}
                            </div>
                          </div>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0">
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/courses/${course.id}`}><Eye className="h-4 w-4 mr-2" />View</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/courses/${course.id}/edit`}><Edit className="h-4 w-4 mr-2" />Edit</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem asChild>
                                <Link href={`/dashboard/courses/${course.id}/modules`}><BookOpen className="h-4 w-4 mr-2" />Modules</Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handlePublishToggle(course)}>
                                <Eye className="h-4 w-4 mr-2" />
                                {course.status === CourseStatus.PUBLISHED ? 'Unpublish' : 'Publish'}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDuplicate(course.id)} disabled={duplicatingId === course.id}>
                                <Copy className="h-4 w-4 mr-2" />Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem onClick={() => handleDelete(course.id)} className="text-red-600" disabled={deletingId === course.id}>
                                <Trash className="h-4 w-4 mr-2" />Delete
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-sm">
                          <div><p className="text-gray-500 text-xs">Status</p>{getStatusBadge(course.status)}</div>
                          <div><p className="text-gray-500 text-xs">Level</p>{getLevelBadge(course.level) ?? <span className="text-gray-400">—</span>}</div>
                          <div><p className="text-gray-500 text-xs">Duration</p><p>{formatDuration(course.duration)}</p></div>
                          <div><p className="text-gray-500 text-xs">Price</p><p className="font-medium">{formatPrice(course.price)}</p></div>
                          <div>
                            <p className="text-gray-500 text-xs">Enrolled</p>
                            <div className="flex items-center gap-1"><Users className="h-3.5 w-3.5 text-gray-400" />{course.currentEnrollments ?? 0}</div>
                          </div>
                          <div>
                            <p className="text-gray-500 text-xs">Rating</p>
                            {course.averageRating
                              ? <div className="flex items-center gap-1"><Star className="h-3.5 w-3.5 text-yellow-400 fill-yellow-400" />{course.averageRating.toFixed(1)}</div>
                              : <span className="text-gray-400">—</span>}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>

              {/* Pagination */}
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
        </CardContent>
      </Card>
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import {
  enrollmentsService, Enrollment, EnrollmentStatus,
  EnrollmentSource, BulkEnrollmentDto, UpdateEnrollmentDto,
} from '@/lib/services/enrollments.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/system/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/system/textarea'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/system/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/system/table'
import {
  ArrowLeft, Search, RefreshCw, Users, CheckCircle,
  Clock, MoreVertical, Loader2, AlertCircle, Filter,
  X, UserPlus, ChevronRight, Award, TrendingUp,
  DollarSign, XCircle, ArrowRightLeft,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: EnrollmentStatus) {
  const map: Record<EnrollmentStatus, { label: string; className: string }> = {
    [EnrollmentStatus.ACTIVE]:    { label: 'Active',    className: 'bg-green-50 text-green-700 border-green-200' },
    [EnrollmentStatus.COMPLETED]: { label: 'Completed', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    [EnrollmentStatus.EXPIRED]:   { label: 'Expired',   className: 'bg-orange-50 text-orange-700 border-orange-200' },
    [EnrollmentStatus.CANCELLED]: { label: 'Cancelled', className: 'bg-red-50 text-red-700 border-red-200' },
    [EnrollmentStatus.PENDING]:   { label: 'Pending',   className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function formatDate(date?: string) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric' })
}

function formatDuration(minutes: number) {
  if (!minutes) return '0m'
  const h = Math.floor(minutes / 60)
  const m = Math.round(minutes % 60)
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function ProgressBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            value >= 100 ? 'bg-blue-500' : value > 50 ? 'bg-green-500' : 'bg-yellow-400'
          }`}
          style={{ width: `${Math.min(100, value)}%` }}
        />
      </div>
      <span className="text-xs text-gray-500 shrink-0 w-8 text-right">{Math.round(value)}%</span>
    </div>
  )
}

// ── Stat Card ──────────────────────────────────────────────────────────────

function StatCard({ icon, label, value, sub, color = 'bg-blue-50 text-blue-600' }: {
  icon: React.ReactNode
  label: string
  value: string | number
  sub?: string
  color?: string
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardContent className="p-4 flex items-center gap-3">
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
          {icon}
        </div>
        <div>
          <p className="text-xs text-gray-500">{label}</p>
          <p className="text-xl font-bold text-gray-900">{value}</p>
          {sub && <p className="text-xs text-gray-400">{sub}</p>}
        </div>
      </CardContent>
    </Card>
  )
}

// ── Bulk Enroll Form ───────────────────────────────────────────────────────

function BulkEnrollForm({
  courseId,
  onSave,
  onCancel,
  saving,
}: {
  courseId: string
  onSave: (dto: BulkEnrollmentDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [userIdsText, setUserIdsText] = useState('')
  const [source, setSource] = useState<EnrollmentSource>(EnrollmentSource.INVITE)
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    const ids = userIdsText
      .split(/[\n,]+/)
      .map(s => s.trim())
      .filter(Boolean)

    if (ids.length === 0) {
      setError('Enter at least one user ID')
      return
    }
    setError('')
    await onSave({ userIds: ids, courseId, source })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">
          User IDs <span className="text-red-500">*</span>
        </Label>
        <Textarea
          placeholder="Paste user IDs — one per line or comma-separated"
          value={userIdsText}
          onChange={e => { setUserIdsText(e.target.value); setError('') }}
          rows={5}
          className={`resize-none text-sm font-mono ${error ? 'border-red-400' : ''}`}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
        <p className="text-xs text-gray-500">
          {userIdsText.split(/[\n,]+/).filter(s => s.trim()).length} user{userIdsText.split(/[\n,]+/).filter(s => s.trim()).length !== 1 ? 's' : ''} entered
        </p>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Enrollment Source</Label>
        <Select value={source} onValueChange={v => setSource(v as EnrollmentSource)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={EnrollmentSource.INVITE}>Invite</SelectItem>
            <SelectItem value={EnrollmentSource.DIRECT}>Direct</SelectItem>
            <SelectItem value={EnrollmentSource.FREE}>Free</SelectItem>
            <SelectItem value={EnrollmentSource.BUNDLE}>Bundle</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Enrolling…</>
            : <><UserPlus className="h-3.5 w-3.5 mr-1.5" /> Bulk Enroll</>}
        </Button>
      </div>
    </div>
  )
}

// ── Transfer Form ──────────────────────────────────────────────────────────

function TransferForm({
  enrollment,
  onSave,
  onCancel,
  saving,
}: {
  enrollment: Enrollment
  onSave: (newUserId: string, reason: string) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [newUserId, setNewUserId] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')

  const handleSubmit = async () => {
    if (!newUserId.trim()) { setError('User ID is required'); return }
    setError('')
    await onSave(newUserId.trim(), reason.trim())
  }

  return (
    <div className="space-y-4">
      <div className="p-3 bg-amber-50 border border-amber-100 rounded-lg text-xs text-amber-700">
        Transferring enrollment from{' '}
        <span className="font-semibold">{enrollment.user?.firstName} {enrollment.user?.lastName}</span>.
        Progress will be reset for the new user.
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">New User ID <span className="text-red-500">*</span></Label>
        <Input
          placeholder="Paste the new user's ID"
          value={newUserId}
          onChange={e => { setNewUserId(e.target.value); setError('') }}
          className={error ? 'border-red-400' : ''}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Reason (optional)</Label>
        <Textarea
          placeholder="Reason for transfer..."
          value={reason}
          onChange={e => setReason(e.target.value)}
          rows={3}
          className="resize-none text-sm"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button
          size="sm"
          className="bg-blue-600 hover:bg-blue-700"
          onClick={handleSubmit}
          disabled={saving}
        >
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Transferring…</>
            : 'Transfer Enrollment'}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CourseEnrollmentsPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]               = useState<Course | null>(null)
  const [enrollments, setEnrollments]     = useState<Enrollment[]>([])
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState<string | null>(null)
  const [retryCount, setRetryCount]       = useState(0)

  // Filters
  const [search, setSearch]               = useState('')
  const [statusFilter, setStatusFilter]   = useState('')
  const [showFilters, setShowFilters]     = useState(false)

  // Dialogs
  const [bulkOpen, setBulkOpen]           = useState(false)
  const [transferEnrollment, setTransferEnrollment] = useState<Enrollment | null>(null)
  const [saving, setSaving]               = useState(false)
  const [actionId, setActionId]           = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, enrollmentData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        enrollmentsService.getCourseEnrollments(courseId, activeOrg.id, {
          search: search || undefined,
          status: statusFilter as any || undefined,
        }),
      ])
      setCourse(courseData)
      setEnrollments(Array.isArray(enrollmentData) ? enrollmentData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load enrollments')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, search, statusFilter, retryCount])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleBulkEnroll = async (dto: BulkEnrollmentDto) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      const result = await enrollmentsService.bulkEnroll(activeOrg.id, dto)
      toast({
        title: `Enrolled ${result.success} user${result.success !== 1 ? 's' : ''}`,
        description: result.failed > 0
          ? `${result.failed} failed. Check console for details.`
          : 'All users enrolled successfully.',
      })
      if (result.errors.length) console.warn('Bulk enroll errors:', result.errors)
      setBulkOpen(false)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Bulk enroll failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleComplete = async (enrollment: Enrollment) => {
    if (!activeOrg?.id) return
    setActionId(enrollment.id)
    try {
      if (enrollment.status === EnrollmentStatus.COMPLETED) {
        await enrollmentsService.uncomplete(enrollment.id, activeOrg.id)
        toast({ title: 'Enrollment marked as active' })
      } else {
        await enrollmentsService.complete(enrollment.id, activeOrg.id)
        toast({ title: 'Enrollment marked as complete' })
      }
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setActionId(null)
    }
  }

  const handleCancel = async (enrollmentId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Cancel this enrollment? The student will lose access.')) return
    setActionId(enrollmentId)
    try {
      await enrollmentsService.cancel(enrollmentId, activeOrg.id)
      toast({ title: 'Enrollment cancelled' })
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setActionId(null)
    }
  }

  const handleTransfer = async (newUserId: string, reason: string) => {
    if (!activeOrg?.id || !transferEnrollment) return
    setSaving(true)
    try {
      await enrollmentsService.transfer(transferEnrollment.id, activeOrg.id, { newUserId, reason })
      toast({ title: 'Enrollment transferred' })
      setTransferEnrollment(null)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Transfer failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateProgress = async (enrollmentId: string, dto: UpdateEnrollmentDto) => {
    if (!activeOrg?.id) return
    try {
      await enrollmentsService.update(enrollmentId, activeOrg.id, dto)
      toast({ title: 'Enrollment updated' })
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Update failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    }
  }

  // ── Stats ──────────────────────────────────────────────────────────────

  const total     = enrollments.length
  const active    = enrollments.filter(e => e.status === EnrollmentStatus.ACTIVE).length
  const completed = enrollments.filter(e => e.status === EnrollmentStatus.COMPLETED).length
  const avgProg   = total > 0
    ? Math.round(enrollments.reduce((s, e) => s + e.progress, 0) / total)
    : 0

  // ── Loading ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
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

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-7xl mx-auto space-y-6">

      {/* Breadcrumb + Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Link href="/dashboard/courses" className="hover:text-gray-600">Courses</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}`} className="hover:text-gray-600 truncate max-w-[160px]">
            {course?.title ?? '…'}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600">Enrollments</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">Enrollments</h1>
            <p className="text-sm text-gray-500">{course?.title}</p>
          </div>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
            onClick={() => setBulkOpen(true)}
          >
            <UserPlus className="h-4 w-4 mr-1" /> Bulk Enroll
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Total"
          value={total}
          color="bg-blue-50 text-blue-600"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Active"
          value={active}
          sub={`${total > 0 ? Math.round((active / total) * 100) : 0}% of total`}
          color="bg-green-50 text-green-600"
        />
        <StatCard
          icon={<CheckCircle className="h-5 w-5" />}
          label="Completed"
          value={completed}
          sub={`${total > 0 ? Math.round((completed / total) * 100) : 0}% completion`}
          color="bg-purple-50 text-purple-600"
        />
        <StatCard
          icon={<TrendingUp className="h-5 w-5" />}
          label="Avg Progress"
          value={`${avgProg}%`}
          color="bg-orange-50 text-orange-600"
        />
      </div>

      {/* Filters + Table */}
      <Card className="border-0 shadow-sm">
        <CardHeader className="pb-3 px-4 sm:px-6">
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base">Student List</CardTitle>
                <CardDescription className="text-xs">{total} enrollment{total !== 1 ? 's' : ''}</CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setRetryCount(c => c + 1)}
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </Button>
            </div>

            {/* Search + filter bar */}
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search by name or email..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Button variant="outline" size="sm" onClick={() => setShowFilters(!showFilters)} className="sm:hidden">
                <Filter className="h-4 w-4 mr-1" /> Filters
              </Button>

              <div className="hidden sm:flex gap-2">
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-36">
                    <SelectValue placeholder="All statuses" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value={EnrollmentStatus.ACTIVE}>Active</SelectItem>
                    <SelectItem value={EnrollmentStatus.COMPLETED}>Completed</SelectItem>
                    <SelectItem value={EnrollmentStatus.CANCELLED}>Cancelled</SelectItem>
                    <SelectItem value={EnrollmentStatus.EXPIRED}>Expired</SelectItem>
                    <SelectItem value={EnrollmentStatus.PENDING}>Pending</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Mobile filters */}
            {showFilters && (
              <div className="sm:hidden bg-gray-50 p-3 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium">Filters</p>
                  <Button variant="ghost" size="sm" onClick={() => setShowFilters(false)}>
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger><SelectValue placeholder="All statuses" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">All statuses</SelectItem>
                    <SelectItem value={EnrollmentStatus.ACTIVE}>Active</SelectItem>
                    <SelectItem value={EnrollmentStatus.COMPLETED}>Completed</SelectItem>
                    <SelectItem value={EnrollmentStatus.CANCELLED}>Cancelled</SelectItem>
                    <SelectItem value={EnrollmentStatus.EXPIRED}>Expired</SelectItem>
                  </SelectContent>
                </Select>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => { setStatusFilter(''); setShowFilters(false) }}
                  >
                    Clear
                  </Button>
                  <Button className="flex-1 bg-blue-600" onClick={() => setShowFilters(false)}>
                    Apply
                  </Button>
                </div>
              </div>
            )}
          </div>
        </CardHeader>

        <CardContent className="px-0">

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <Table>
              <TableHeader className="bg-gray-50">
                <TableRow>
                  <TableHead className="font-semibold px-6">Student</TableHead>
                  <TableHead className="font-semibold">Status</TableHead>
                  <TableHead className="font-semibold">Progress</TableHead>
                  <TableHead className="font-semibold">Lessons</TableHead>
                  <TableHead className="font-semibold">Time Spent</TableHead>
                  <TableHead className="font-semibold">Enrolled</TableHead>
                  <TableHead className="font-semibold">Certificate</TableHead>
                  <TableHead className="font-semibold text-right px-6">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enrollments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-gray-500">
                      <Users className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                      <p className="font-medium">No enrollments found</p>
                      <p className="text-sm mt-1">
                        {search || statusFilter ? 'Try adjusting your filters' : 'Use Bulk Enroll to add students'}
                      </p>
                    </TableCell>
                  </TableRow>
                ) : (
                  enrollments.map((enrollment) => (
                    <TableRow key={enrollment.id} className="hover:bg-gray-50">
                      <TableCell className="px-6">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-blue-700">
                              {enrollment.user?.firstName?.[0] ?? enrollment.user?.email?.[0]?.toUpperCase() ?? '?'}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-gray-900 truncate">
                              {enrollment.user?.firstName
                                ? `${enrollment.user.firstName} ${enrollment.user.lastName ?? ''}`
                                : enrollment.user?.email}
                            </p>
                            <p className="text-xs text-gray-500 truncate">{enrollment.user?.email}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(enrollment.status)}</TableCell>
                      <TableCell className="w-36">
                        <ProgressBar value={enrollment.progress} />
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {enrollment.completedLessons}/{enrollment.totalLessons}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">
                          {formatDuration(enrollment.timeSpent)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">{formatDate(enrollment.startedAt)}</span>
                      </TableCell>
                      <TableCell>
                        {enrollment.certificateIssued ? (
                          <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                            <Award className="h-3 w-3 mr-1" /> Issued
                          </Badge>
                        ) : enrollment.certificateEligible ? (
                          <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                            Eligible
                          </Badge>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right px-6">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                              {actionId === enrollment.id
                                ? <Loader2 className="h-4 w-4 animate-spin" />
                                : <MoreVertical className="h-4 w-4" />}
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-48">
                            <DropdownMenuItem
                              onClick={() => handleComplete(enrollment)}
                              className="cursor-pointer"
                              disabled={
                                enrollment.status === EnrollmentStatus.CANCELLED ||
                                enrollment.status === EnrollmentStatus.EXPIRED
                              }
                            >
                              <CheckCircle className="h-4 w-4 mr-2" />
                              {enrollment.status === EnrollmentStatus.COMPLETED
                                ? 'Mark as Active'
                                : 'Mark as Complete'}
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={() => setTransferEnrollment(enrollment)}
                              className="cursor-pointer"
                            >
                              <ArrowRightLeft className="h-4 w-4 mr-2" /> Transfer
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              onClick={() => handleCancel(enrollment.id)}
                              className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                              disabled={
                                enrollment.status === EnrollmentStatus.CANCELLED ||
                                enrollment.status === EnrollmentStatus.COMPLETED
                              }
                            >
                              <XCircle className="h-4 w-4 mr-2" /> Cancel Enrollment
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
          <div className="md:hidden space-y-3 px-4">
            {enrollments.length === 0 ? (
              <div className="text-center py-10">
                <Users className="h-12 w-12 text-gray-300 mx-auto mb-3" />
                <p className="font-medium text-gray-600">No enrollments found</p>
              </div>
            ) : (
              enrollments.map((enrollment) => (
                <Card key={enrollment.id} className="overflow-hidden">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                          <span className="text-sm font-semibold text-blue-700">
                            {enrollment.user?.firstName?.[0] ?? '?'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm text-gray-900">
                            {enrollment.user?.firstName
                              ? `${enrollment.user.firstName} ${enrollment.user.lastName ?? ''}`
                              : enrollment.user?.email}
                          </p>
                          <p className="text-xs text-gray-500">{enrollment.user?.email}</p>
                        </div>
                      </div>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0">
                            <MoreVertical className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => handleComplete(enrollment)}>
                            <CheckCircle className="h-4 w-4 mr-2" />
                            {enrollment.status === EnrollmentStatus.COMPLETED ? 'Mark Active' : 'Mark Complete'}
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setTransferEnrollment(enrollment)}>
                            <ArrowRightLeft className="h-4 w-4 mr-2" /> Transfer
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={() => handleCancel(enrollment.id)}
                            className="text-red-600"
                            disabled={enrollment.status === EnrollmentStatus.CANCELLED}
                          >
                            <XCircle className="h-4 w-4 mr-2" /> Cancel
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Status</span>
                        {getStatusBadge(enrollment.status)}
                      </div>
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-gray-500">Progress</span>
                          <span className="text-gray-700">{Math.round(enrollment.progress)}%</span>
                        </div>
                        <ProgressBar value={enrollment.progress} />
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Lessons</span>
                        <span>{enrollment.completedLessons}/{enrollment.totalLessons}</span>
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-gray-500">Enrolled</span>
                        <span>{formatDate(enrollment.startedAt)}</span>
                      </div>
                      {enrollment.certificateIssued && (
                        <div className="flex items-center gap-1 text-xs text-yellow-700">
                          <Award className="h-3 w-3" /> Certificate issued
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        </CardContent>
      </Card>

      {/* ── Bulk Enroll Dialog ─────────────────────────────────────────── */}
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Bulk Enroll Students</DialogTitle>
            <DialogDescription>
              Enroll multiple users into <span className="font-medium">{course?.title}</span> at once.
            </DialogDescription>
          </DialogHeader>
          <BulkEnrollForm
            courseId={courseId}
            onSave={handleBulkEnroll}
            onCancel={() => setBulkOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Transfer Dialog ────────────────────────────────────────────── */}
      <Dialog open={!!transferEnrollment} onOpenChange={open => { if (!open) setTransferEnrollment(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer Enrollment</DialogTitle>
            <DialogDescription>Move this enrollment to a different user.</DialogDescription>
          </DialogHeader>
          {transferEnrollment && (
            <TransferForm
              enrollment={transferEnrollment}
              onSave={handleTransfer}
              onCancel={() => setTransferEnrollment(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
'use client'

import { useState, useEffect } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import {
  liveSessionsService, LiveSession, SessionStatus, Platform,
  AttendanceStatus, SessionAttendee, CreateLiveSessionDto,
  UpdateLiveSessionDto, LiveSessionFilterDto,
} from '@/lib/services/live-sessions.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/system/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  Plus, Trash, Edit, RefreshCw, Radio,
  MoreVertical, Loader2, AlertCircle, Clock,
  Users, ExternalLink, Video, CheckCircle,
  XCircle, Search, Filter, X, Calendar,
  Play, Square, Ban,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/system/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: SessionStatus) {
  const map: Record<SessionStatus, { label: string; className: string }> = {
    [SessionStatus.SCHEDULED]: { label: 'Scheduled', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    [SessionStatus.LIVE]:      { label: 'Live',      className: 'bg-green-50 text-green-700 border-green-200 animate-pulse' },
    [SessionStatus.COMPLETED]: { label: 'Completed', className: 'bg-gray-50 text-gray-600 border-gray-200' },
    [SessionStatus.CANCELLED]: { label: 'Cancelled', className: 'bg-red-50 text-red-700 border-red-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function getAttendanceBadge(status: AttendanceStatus) {
  const map: Record<AttendanceStatus, { label: string; className: string }> = {
    [AttendanceStatus.REGISTERED]: { label: 'Registered', className: 'bg-blue-50 text-blue-700 border-blue-200' },
    [AttendanceStatus.ATTENDED]:   { label: 'Attended',   className: 'bg-green-50 text-green-700 border-green-200' },
    [AttendanceStatus.ABSENT]:     { label: 'Absent',     className: 'bg-red-50 text-red-700 border-red-200' },
    [AttendanceStatus.CANCELLED]:  { label: 'Cancelled',  className: 'bg-gray-50 text-gray-500 border-gray-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

function getPlatformIcon(platform?: Platform) {
  if (!platform) return <Video className="h-4 w-4 text-gray-400" />
  return <Video className="h-4 w-4 text-blue-500" />
}

function formatDateTime(date: string) {
  return new Date(date).toLocaleString('en-NG', {
    weekday: 'short', day: 'numeric', month: 'short',
    year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

function formatDuration(minutes: number) {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function isUpcoming(session: LiveSession) {
  return new Date(session.scheduledAt) > new Date() && session.status === SessionStatus.SCHEDULED
}

function isStartingSoon(session: LiveSession) {
  const diff = new Date(session.scheduledAt).getTime() - Date.now()
  return diff > 0 && diff < 30 * 60 * 1000
}

// ── Session Form ───────────────────────────────────────────────────────────

function SessionForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Partial<LiveSession>
  onSave: (dto: CreateLiveSessionDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [title, setTitle]                   = useState(initial?.title ?? '')
  const [description, setDescription]       = useState(initial?.description ?? '')
  const [courseId, setCourseId]             = useState(initial?.courseId ?? '')
  const [moduleId, setModuleId]             = useState(initial?.moduleId ?? '')
  const [scheduledAt, setScheduledAt]       = useState(
    initial?.scheduledAt
      ? new Date(initial.scheduledAt).toISOString().slice(0, 16)
      : ''
  )
  const [duration, setDuration]             = useState(initial?.duration?.toString() ?? '60')
  const [meetingUrl, setMeetingUrl]         = useState(initial?.meetingUrl ?? '')
  const [platform, setPlatform]             = useState<Platform | ''>(initial?.platform ?? '')
  const [maxParticipants, setMaxParticipants] = useState(initial?.maxParticipants?.toString() ?? '')
  const [requireRegistration, setRequireRegistration] = useState(initial?.requireRegistration ?? false)
  const [isPublic, setIsPublic]             = useState(initial?.isPublic ?? true)
  const [errors, setErrors]                 = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (!scheduledAt) e.scheduledAt = 'Scheduled time is required'
    if (!duration || Number(duration) < 1) e.duration = 'Duration must be at least 1 minute'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSave({
      title: title.trim(),
      description: description.trim() || undefined,
      courseId: courseId.trim() || undefined,
      moduleId: moduleId.trim() || undefined,
      scheduledAt,
      duration: Number(duration),
      meetingUrl: meetingUrl.trim() || undefined,
      platform: platform || undefined,
      maxParticipants: maxParticipants ? Number(maxParticipants) : undefined,
      requireRegistration,
      isPublic,
    })
  }

  return (
    <div className="space-y-4">

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Title <span className="text-red-500">*</span></Label>
        <Input
          placeholder="e.g. Live Q&A — Module 3"
          value={title}
          onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: '' })) }}
          className={errors.title ? 'border-red-400' : ''}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description</Label>
        <Textarea
          placeholder="What will be covered in this session?"
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          className="resize-none text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">
            Scheduled At <span className="text-red-500">*</span>
          </Label>
          <Input
            type="datetime-local"
            value={scheduledAt}
            onChange={e => { setScheduledAt(e.target.value); if (errors.scheduledAt) setErrors(p => ({ ...p, scheduledAt: '' })) }}
            className={errors.scheduledAt ? 'border-red-400' : ''}
            min={new Date().toISOString().slice(0, 16)}
          />
          {errors.scheduledAt && <p className="text-xs text-red-500">{errors.scheduledAt}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Duration (minutes) <span className="text-red-500">*</span></Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="60"
              value={duration}
              onChange={e => { setDuration(e.target.value); if (errors.duration) setErrors(p => ({ ...p, duration: '' })) }}
              className={`pl-9 ${errors.duration ? 'border-red-400' : ''}`}
              type="number" min={1}
            />
          </div>
          {errors.duration && <p className="text-xs text-red-500">{errors.duration}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Platform</Label>
          <Select value={platform} onValueChange={v => setPlatform(v as Platform)}>
            <SelectTrigger>
              <SelectValue placeholder="Select platform" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={Platform.ZOOM}>Zoom</SelectItem>
              <SelectItem value={Platform.GOOGLE_MEET}>Google Meet</SelectItem>
              <SelectItem value={Platform.MICROSOFT_TEAMS}>Microsoft Teams</SelectItem>
              <SelectItem value={Platform.CUSTOM}>Custom</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Max Participants</Label>
          <div className="relative">
            <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="No limit"
              value={maxParticipants}
              onChange={e => setMaxParticipants(e.target.value)}
              className="pl-9"
              type="number" min={1}
            />
          </div>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Meeting URL</Label>
        <Input
          placeholder="https://zoom.us/j/..."
          value={meetingUrl}
          onChange={e => setMeetingUrl(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Course ID (optional)</Label>
          <Input
            placeholder="Link to a course"
            value={courseId}
            onChange={e => setCourseId(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Module ID (optional)</Label>
          <Input
            placeholder="Link to a module"
            value={moduleId}
            onChange={e => setModuleId(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
          <div>
            <p className="text-sm font-medium text-gray-800">Require registration</p>
            <p className="text-xs text-gray-500">Students must register before joining</p>
          </div>
          <Switch checked={requireRegistration} onCheckedChange={setRequireRegistration} />
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
          <div>
            <p className="text-sm font-medium text-gray-800">Public session</p>
            <p className="text-xs text-gray-500">Visible to all users in the organisation</p>
          </div>
          <Switch checked={isPublic} onCheckedChange={setIsPublic} />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={saving}>
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : initial?.id ? 'Update Session' : 'Create Session'}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function LiveSessionsPage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [sessions, setSessions]       = useState<LiveSession[]>([])
  const [loading, setLoading]         = useState(true)
  const [error, setError]             = useState<string | null>(null)
  const [retryCount, setRetryCount]   = useState(0)

  // Filters
  const [search, setSearch]           = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [showFilters, setShowFilters] = useState(false)

  // Selected session for attendees
  const [selectedSession, setSelectedSession] = useState<LiveSession | null>(null)
  const [attendees, setAttendees]     = useState<SessionAttendee[]>([])
  const [attendeesLoading, setAttendeesLoading] = useState(false)

  // Dialogs
  const [createOpen, setCreateOpen]   = useState(false)
  const [editSession, setEditSession] = useState<LiveSession | null>(null)
  const [recordingDialog, setRecordingDialog] = useState<LiveSession | null>(null)
  const [recordingUrl, setRecordingUrl] = useState('')
  const [saving, setSaving]           = useState(false)
  const [actionId, setActionId]       = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchSessions = async () => {
    if (!activeOrg?.id) return
    setLoading(true)
    setError(null)
    try {
      const filter: LiveSessionFilterDto = {
        status: statusFilter as SessionStatus || undefined,
        search: search || undefined,
      }
      const data = await liveSessionsService.list(activeOrg.id, filter)
      setSessions(Array.isArray(data) ? data : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load sessions')
    } finally {
      setLoading(false)
    }
  }

  const fetchAttendees = async (sessionId: string) => {
    if (!activeOrg?.id) return
    setAttendeesLoading(true)
    try {
      const data = await liveSessionsService.getAttendees(sessionId, activeOrg.id)
      setAttendees(Array.isArray(data) ? data : [])
    } catch (err: any) {
      toast({ title: 'Failed to load attendees', description: err.message, variant: 'destructive' })
    } finally {
      setAttendeesLoading(false)
    }
  }

  useEffect(() => { fetchSessions() }, [activeOrg?.id, statusFilter, search, retryCount])
  useEffect(() => { if (selectedSession) fetchAttendees(selectedSession.id) }, [selectedSession])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleCreate = async (dto: CreateLiveSessionDto) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await liveSessionsService.create(activeOrg.id, dto)
      toast({ title: 'Session created' })
      setCreateOpen(false)
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (dto: CreateLiveSessionDto) => {
    if (!activeOrg?.id || !editSession) return
    setSaving(true)
    try {
      await liveSessionsService.update(editSession.id, activeOrg.id, { id: editSession.id, ...dto })
      toast({ title: 'Session updated' })
      setEditSession(null)
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (sessionId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this session? Registered attendees will be notified.')) return
    setActionId(sessionId)
    try {
      await liveSessionsService.remove(sessionId, activeOrg.id)
      toast({ title: 'Session deleted' })
      if (selectedSession?.id === sessionId) setSelectedSession(null)
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setActionId(null)
    }
  }

  const handleStart = async (session: LiveSession) => {
    if (!activeOrg?.id) return
    setActionId(session.id)
    try {
      await liveSessionsService.start(session.id, activeOrg.id)
      toast({ title: 'Session started', description: 'Students can now join.' })
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setActionId(null)
    }
  }

  const handleEnd = async (session: LiveSession) => {
    if (!activeOrg?.id) return
    if (!confirm('End this live session?')) return
    setActionId(session.id)
    try {
      await liveSessionsService.end(session.id, activeOrg.id)
      toast({ title: 'Session ended' })
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setActionId(null)
    }
  }

  const handleCancel = async (session: LiveSession) => {
    if (!activeOrg?.id) return
    if (!confirm('Cancel this session? Registered attendees will be notified.')) return
    setActionId(session.id)
    try {
      await liveSessionsService.cancel(session.id, activeOrg.id)
      toast({ title: 'Session cancelled' })
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setActionId(null)
    }
  }

  const handleUpdateRecording = async () => {
    if (!activeOrg?.id || !recordingDialog) return
    setSaving(true)
    try {
      await liveSessionsService.updateRecording(recordingDialog.id, activeOrg.id, recordingUrl)
      toast({ title: 'Recording URL updated' })
      setRecordingDialog(null)
      setRecordingUrl('')
      fetchSessions()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateAttendance = async (attendeeId: string, status: AttendanceStatus) => {
    if (!activeOrg?.id) return
    try {
      await liveSessionsService.updateAttendance(attendeeId, activeOrg.id, { status })
      toast({ title: 'Attendance updated' })
      if (selectedSession) fetchAttendees(selectedSession.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    }
  }

  // ── Filtered sessions ──────────────────────────────────────────────────

  const filteredSessions = sessions.filter(s => {
    if (!search) return true
    const q = search.toLowerCase()
    return (
      s.title?.toLowerCase().includes(q) ||
      s.instructor?.email?.toLowerCase().includes(q) ||
      s.course?.title?.toLowerCase().includes(q)
    )
  })

  const upcomingCount = sessions.filter(s => isUpcoming(s)).length
  const liveCount     = sessions.filter(s => s.status === SessionStatus.LIVE).length
  const completedCount = sessions.filter(s => s.status === SessionStatus.COMPLETED).length

  // ── Loading / Error ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-9 w-36" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">Live Sessions</h1>
          <p className="text-sm text-gray-500 mt-1">Schedule and manage live learning sessions</p>
        </div>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4 mr-1" /> New Session
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Upcoming</p>
            <p className="text-2xl font-bold text-blue-700">{upcomingCount}</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Live Now</p>
            <p className={`text-2xl font-bold ${liveCount > 0 ? 'text-green-700' : 'text-gray-500'}`}>
              {liveCount}
            </p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-sm">
          <CardContent className="p-4">
            <p className="text-xs text-gray-500">Completed</p>
            <p className="text-2xl font-bold text-gray-700">{completedCount}</p>
          </CardContent>
        </Card>
      </div>

      {/* Session list + detail split */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* ── Session List ─────────────────────────────────────────────── */}
        <div className="lg:col-span-3 space-y-3">

          {/* Search + filter */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search sessions..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All</SelectItem>
                <SelectItem value={SessionStatus.SCHEDULED}>Scheduled</SelectItem>
                <SelectItem value={SessionStatus.LIVE}>Live</SelectItem>
                <SelectItem value={SessionStatus.COMPLETED}>Completed</SelectItem>
                <SelectItem value={SessionStatus.CANCELLED}>Cancelled</SelectItem>
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={() => setRetryCount(c => c + 1)}>
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </Button>
          </div>

          {/* List */}
          {filteredSessions.length === 0 ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
              <Radio className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600">No sessions found</p>
              <p className="text-sm text-gray-400 mt-1 mb-4">
                {search || statusFilter ? 'Try adjusting your filters' : 'Schedule your first live session'}
              </p>
              {!search && !statusFilter && (
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> Schedule Session
                </Button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSessions.map(session => (
                <Card
                  key={session.id}
                  className={`border cursor-pointer transition-all hover:shadow-md ${
                    selectedSession?.id === session.id ? 'ring-2 ring-blue-500 shadow-md' : 'shadow-sm'
                  }`}
                  onClick={() => setSelectedSession(session)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                        session.status === SessionStatus.LIVE ? 'bg-green-100' : 'bg-blue-50'
                      }`}>
                        {getPlatformIcon(session.platform)}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <p className="font-semibold text-sm text-gray-900 truncate">{session.title}</p>
                          {getStatusBadge(session.status)}
                          {isStartingSoon(session) && (
                            <Badge variant="outline" className="text-xs bg-amber-50 text-amber-700 border-amber-200">
                              Starting soon
                            </Badge>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {formatDateTime(session.scheduledAt)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {formatDuration(session.duration)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="h-3 w-3" />
                            {session.registeredCount} registered
                          </span>
                        </div>

                        {session.course && (
                          <p className="text-xs text-gray-400 mt-1 truncate">
                            {session.course.title}
                          </p>
                        )}
                      </div>

                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 shrink-0"
                            onClick={e => e.stopPropagation()}
                          >
                            {actionId === session.id
                              ? <Loader2 className="h-4 w-4 animate-spin" />
                              : <MoreVertical className="h-4 w-4" />}
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-48">
                          {session.meetingUrl && (
                            <DropdownMenuItem asChild>
                              <a href={session.meetingUrl} target="_blank" rel="noopener noreferrer" onClick={e => e.stopPropagation()}>
                                <ExternalLink className="h-4 w-4 mr-2" /> Open Meeting
                              </a>
                            </DropdownMenuItem>
                          )}
                          {session.status === SessionStatus.SCHEDULED && (
                            <DropdownMenuItem
                              onClick={e => { e.stopPropagation(); handleStart(session) }}
                              className="cursor-pointer"
                            >
                              <Play className="h-4 w-4 mr-2" /> Start Session
                            </DropdownMenuItem>
                          )}
                          {session.status === SessionStatus.LIVE && (
                            <DropdownMenuItem
                              onClick={e => { e.stopPropagation(); handleEnd(session) }}
                              className="cursor-pointer"
                            >
                              <Square className="h-4 w-4 mr-2" /> End Session
                            </DropdownMenuItem>
                          )}
                          {session.status === SessionStatus.COMPLETED && (
                            <DropdownMenuItem
                              onClick={e => {
                                e.stopPropagation()
                                setRecordingDialog(session)
                                setRecordingUrl(session.recordingUrl ?? '')
                              }}
                              className="cursor-pointer"
                            >
                              <Video className="h-4 w-4 mr-2" /> Update Recording
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem
                            onClick={e => { e.stopPropagation(); setEditSession(session) }}
                            className="cursor-pointer"
                            disabled={session.status === SessionStatus.COMPLETED}
                          >
                            <Edit className="h-4 w-4 mr-2" /> Edit
                          </DropdownMenuItem>
                          {session.status === SessionStatus.SCHEDULED && (
                            <DropdownMenuItem
                              onClick={e => { e.stopPropagation(); handleCancel(session) }}
                              className="text-orange-600 focus:text-orange-700 focus:bg-orange-50 cursor-pointer"
                            >
                              <Ban className="h-4 w-4 mr-2" /> Cancel
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuSeparator />
                          <DropdownMenuItem
                            onClick={e => { e.stopPropagation(); handleDelete(session.id) }}
                            className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                          >
                            <Trash className="h-4 w-4 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* ── Session Detail ────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          {!selectedSession ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
              <Radio className="h-10 w-10 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600 text-sm">Select a session</p>
              <p className="text-xs text-gray-400 mt-1">Click a session to see attendees and details</p>
            </div>
          ) : (
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold">{selectedSession.title}</CardTitle>
                <CardDescription className="text-xs">
                  {formatDateTime(selectedSession.scheduledAt)} · {formatDuration(selectedSession.duration)}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">

                {/* Session details */}
                <div className="space-y-2 text-sm">
                  {[
                    { label: 'Status',       value: getStatusBadge(selectedSession.status) },
                    { label: 'Platform',     value: selectedSession.platform ?? '—' },
                    { label: 'Registered',   value: `${selectedSession.registeredCount} students` },
                    { label: 'Attended',     value: `${selectedSession.attendedCount} students` },
                    { label: 'Instructor',   value: selectedSession.instructor?.firstName
                        ? `${selectedSession.instructor.firstName} ${selectedSession.instructor.lastName ?? ''}`
                        : selectedSession.instructor?.email },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between py-1 border-b border-gray-50 last:border-0">
                      <span className="text-gray-500 text-xs">{label}</span>
                      <span className="text-xs font-medium text-gray-800">{value}</span>
                    </div>
                  ))}
                </div>

                {/* Meeting links */}
                {selectedSession.meetingUrl && (
                  
                    <a href={selectedSession.meetingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-blue-600 hover:underline"
                  >
                    <ExternalLink className="h-3.5 w-3.5" /> Join Meeting
                  </a>
                )}
                {selectedSession.recordingUrl && (
                  
                    <a href={selectedSession.recordingUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-xs text-purple-600 hover:underline"
                  >
                    <Video className="h-3.5 w-3.5" /> View Recording
                  </a>
                )}

                {/* Attendees */}
                <div>
                  <p className="text-xs font-semibold text-gray-600 mb-2">
                    Attendees ({attendees.length})
                  </p>

                  {attendeesLoading ? (
                    <div className="space-y-2">
                      {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-10 rounded-lg" />)}
                    </div>
                  ) : attendees.length === 0 ? (
                    <p className="text-xs text-gray-400 text-center py-4">No attendees yet</p>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {attendees.map(attendee => (
                        <div key={attendee.id} className="flex items-center gap-2 p-2 rounded-lg hover:bg-gray-50">
                          <div className="h-7 w-7 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <span className="text-xs font-semibold text-blue-700">
                              {attendee.user?.firstName?.[0] ?? attendee.user?.email?.[0]?.toUpperCase() ?? '?'}
                            </span>
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-800 truncate">
                              {attendee.user?.firstName
                                ? `${attendee.user.firstName} ${attendee.user.lastName ?? ''}`
                                : attendee.user?.email}
                            </p>
                          </div>
                          <Select
                            value={attendee.status}
                            onValueChange={v => handleUpdateAttendance(attendee.id, v as AttendanceStatus)}
                          >
                            <SelectTrigger className="h-6 w-24 text-xs px-1">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={AttendanceStatus.REGISTERED}>Registered</SelectItem>
                              <SelectItem value={AttendanceStatus.ATTENDED}>Attended</SelectItem>
                              <SelectItem value={AttendanceStatus.ABSENT}>Absent</SelectItem>
                              <SelectItem value={AttendanceStatus.CANCELLED}>Cancelled</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ── Create Dialog ─────────────────────────────────────────────── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Schedule Live Session</DialogTitle>
            <DialogDescription>Create a new live session for your students.</DialogDescription>
          </DialogHeader>
          <SessionForm
            onSave={handleCreate}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ───────────────────────────────────────────────── */}
      <Dialog open={!!editSession} onOpenChange={open => { if (!open) setEditSession(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Session</DialogTitle>
            <DialogDescription>Update the session details.</DialogDescription>
          </DialogHeader>
          {editSession && (
            <SessionForm
              initial={editSession}
              onSave={handleUpdate}
              onCancel={() => setEditSession(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Recording Dialog ──────────────────────────────────────────── */}
      <Dialog open={!!recordingDialog} onOpenChange={open => { if (!open) { setRecordingDialog(null); setRecordingUrl('') } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Recording</DialogTitle>
            <DialogDescription>Add or update the recording URL for this session.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Recording URL</Label>
              <Input
                placeholder="https://zoom.us/recording/..."
                value={recordingUrl}
                onChange={e => setRecordingUrl(e.target.value)}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => { setRecordingDialog(null); setRecordingUrl('') }} disabled={saving}>
                Cancel
              </Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleUpdateRecording} disabled={saving}>
                {saving ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</> : 'Save Recording'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
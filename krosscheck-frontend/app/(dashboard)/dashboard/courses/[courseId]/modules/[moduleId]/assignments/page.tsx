'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import {
  assignmentsService, Assignment, AssignmentSubmission,
  CreateAssignmentDto, GradeAssignmentDto,
} from '@/lib/services/assignments.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  ArrowLeft, Plus, Trash, Edit, RefreshCw, ClipboardList,
  MoreVertical, Loader2, AlertCircle, ChevronRight, Clock,
  FileText, Users, Award, Download, Eye,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function formatDate(date?: string) {
  if (!date) return '—'
  return new Date(date).toLocaleDateString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}

function formatDateTime(date?: string) {
  if (!date) return '—'
  return new Date(date).toLocaleString('en-NG', {
    day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

function isDueSoon(dueDate?: string) {
  if (!dueDate) return false
  const diff = new Date(dueDate).getTime() - Date.now()
  return diff > 0 && diff < 48 * 60 * 60 * 1000
}

function isOverdue(dueDate?: string) {
  if (!dueDate) return false
  return new Date(dueDate).getTime() < Date.now()
}

// ── Assignment Form ────────────────────────────────────────────────────────

function AssignmentForm({
  moduleId,
  initial,
  onSave,
  onCancel,
  saving,
}: {
  moduleId: string
  initial?: Partial<Assignment>
  onSave: (dto: CreateAssignmentDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [title, setTitle]           = useState(initial?.title ?? '')
  const [description, setDescription] = useState(initial?.description ?? '')
  const [fileUrl, setFileUrl]       = useState(initial?.fileUrl ?? '')
  const [dueDate, setDueDate]       = useState(
    initial?.dueDate ? new Date(initial.dueDate).toISOString().slice(0, 16) : ''
  )
  const [totalMarks, setTotalMarks] = useState(initial?.totalMarks?.toString() ?? '')
  const [errors, setErrors]         = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (totalMarks && (isNaN(Number(totalMarks)) || Number(totalMarks) < 0))
      e.totalMarks = 'Must be a positive number'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSave({
      title: title.trim(),
      moduleId,
      description: description.trim() || undefined,
      fileUrl: fileUrl.trim() || undefined,
      dueDate: dueDate || undefined,
      totalMarks: totalMarks ? Number(totalMarks) : undefined,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Title <span className="text-red-500">*</span></Label>
        <Input
          placeholder="e.g. Module 1 Practical Exercise"
          value={title}
          onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: '' })) }}
          className={errors.title ? 'border-red-400' : ''}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description / Instructions</Label>
        <Textarea
          placeholder="Describe the assignment task, requirements, and submission instructions..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={4}
          className="resize-none text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Due Date</Label>
          <Input
            type="datetime-local"
            value={dueDate}
            onChange={e => setDueDate(e.target.value)}
            min={new Date().toISOString().slice(0, 16)}
          />
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Total Marks</Label>
          <Input
            placeholder="e.g. 100"
            value={totalMarks}
            onChange={e => {
              setTotalMarks(e.target.value)
              if (errors.totalMarks) setErrors(p => ({ ...p, totalMarks: '' }))
            }}
            className={errors.totalMarks ? 'border-red-400' : ''}
            type="number"
            min={0}
          />
          {errors.totalMarks && <p className="text-xs text-red-500">{errors.totalMarks}</p>}
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Reference File URL</Label>
        <Input
          placeholder="https://example.com/assignment-brief.pdf"
          value={fileUrl}
          onChange={e => setFileUrl(e.target.value)}
        />
        <p className="text-xs text-gray-500">Optional: link to an assignment brief or resource file</p>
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
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : initial?.id ? 'Update Assignment' : 'Create Assignment'}
        </Button>
      </div>
    </div>
  )
}

// ── Grade Form ─────────────────────────────────────────────────────────────

function GradeForm({
  submission,
  totalMarks,
  onSave,
  onCancel,
  saving,
}: {
  submission: AssignmentSubmission
  totalMarks?: number
  onSave: (dto: GradeAssignmentDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [score, setScore]       = useState(submission.grade?.toString() ?? '')
  const [feedback, setFeedback] = useState(submission.feedback ?? '')
  const [error, setError]       = useState('')

  const handleSubmit = async () => {
    if (!score || isNaN(Number(score))) { setError('Score is required'); return }
    if (totalMarks && Number(score) > totalMarks) {
      setError(`Score cannot exceed total marks (${totalMarks})`)
      return
    }
    setError('')
    await onSave({ score: Number(score), feedback: feedback.trim() || undefined })
  }

  return (
    <div className="space-y-4">
      <div className="p-3 bg-gray-50 rounded-lg text-sm">
        <p className="font-medium text-gray-800">
          {submission.user?.firstName
            ? `${submission.user.firstName} ${submission.user.lastName ?? ''}`
            : submission.user?.email}
        </p>
        <p className="text-xs text-gray-500 mt-0.5">Submitted {formatDateTime(submission.submittedAt)}</p>
        {submission.fileUrl && (
          <a
            href={submission.fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-blue-600 hover:underline flex items-center gap-1 mt-1"
          >
            <Download className="h-3 w-3" /> View submission
          </a>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">
          Score <span className="text-red-500">*</span>
          {totalMarks && <span className="text-gray-400 font-normal ml-1">/ {totalMarks}</span>}
        </Label>
        <Input
          placeholder={`Score out of ${totalMarks ?? 100}`}
          value={score}
          onChange={e => { setScore(e.target.value); setError('') }}
          className={error ? 'border-red-400' : ''}
          type="number"
          min={0}
          max={totalMarks}
        />
        {error && <p className="text-xs text-red-500">{error}</p>}
        {score && totalMarks && !isNaN(Number(score)) && (
          <p className="text-xs text-gray-500">
            {((Number(score) / totalMarks) * 100).toFixed(1)}%
          </p>
        )}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Feedback</Label>
        <Textarea
          placeholder="Provide constructive feedback for the student..."
          value={feedback}
          onChange={e => setFeedback(e.target.value)}
          rows={4}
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
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : <><Award className="h-3.5 w-3.5 mr-1.5" /> Submit Grade</>}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ModuleAssignmentsPage() {
  const { courseId, moduleId } = useParams<{ courseId: string; moduleId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]         = useState<Course | null>(null)
  const [module, setModule]         = useState<CourseModule | null>(null)
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  // Dialog state
  const [createOpen, setCreateOpen]         = useState(false)
  const [editAssignment, setEditAssignment] = useState<Assignment | null>(null)
  const [viewSubmissions, setViewSubmissions] = useState<Assignment | null>(null)
  const [submissions, setSubmissions]       = useState<AssignmentSubmission[]>([])
  const [submissionsLoading, setSubmissionsLoading] = useState(false)
  const [gradeSubmission, setGradeSubmission] = useState<AssignmentSubmission | null>(null)
  const [saving, setSaving]                 = useState(false)
  const [deletingId, setDeletingId]         = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId || !moduleId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, moduleData, assignData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        modulesService.getOne(moduleId, activeOrg.id),
        assignmentsService.getModuleAssignments(moduleId, activeOrg.id),
      ])
      setCourse(courseData)
      setModule(moduleData)
      setAssignments(Array.isArray(assignData) ? assignData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load assignments')
    } finally {
      setLoading(false)
    }
  }

  const fetchSubmissions = async (assignmentId: string) => {
    if (!activeOrg?.id) return
    setSubmissionsLoading(true)
    try {
      const data = await assignmentsService.getSubmissions(assignmentId, activeOrg.id)
      setSubmissions(Array.isArray(data) ? data : [])
    } catch (err: any) {
      toast({ title: 'Failed to load submissions', description: err.message, variant: 'destructive' })
    } finally {
      setSubmissionsLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, moduleId, retryCount])

  useEffect(() => {
    if (viewSubmissions) fetchSubmissions(viewSubmissions.id)
  }, [viewSubmissions])

  // ── Handlers ───────────────────────────────────────────────────────────

  const handleCreate = async (dto: CreateAssignmentDto) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await assignmentsService.create(activeOrg.id, { ...dto, moduleId })
      toast({ title: 'Assignment created' })
      setCreateOpen(false)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to create',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (dto: CreateAssignmentDto) => {
    if (!activeOrg?.id || !editAssignment) return
    setSaving(true)
    try {
      await assignmentsService.update(editAssignment.id, activeOrg.id, dto)
      toast({ title: 'Assignment updated' })
      setEditAssignment(null)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to update',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (assignmentId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this assignment and all submissions? This cannot be undone.')) return
    setDeletingId(assignmentId)
    try {
      await assignmentsService.remove(assignmentId, activeOrg.id)
      toast({ title: 'Assignment deleted' })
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

  const handleGrade = async (dto: GradeAssignmentDto) => {
    if (!activeOrg?.id || !gradeSubmission) return
    setSaving(true)
    try {
      await assignmentsService.grade(gradeSubmission.id, activeOrg.id, dto)
      toast({ title: 'Grade submitted' })
      setGradeSubmission(null)
      if (viewSubmissions) fetchSubmissions(viewSubmissions.id)
    } catch (err: any) {
      toast({
        title: 'Failed to grade',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // ── Loading / Error ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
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

  const gradedCount = assignments.reduce((sum, a) => sum + (a.gradedCount ?? 0), 0)
  const submissionCount = assignments.reduce((sum, a) => sum + (a.submissionCount ?? 0), 0)

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Breadcrumb + Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-xs text-gray-400 flex-wrap">
          <Link href="/dashboard/courses" className="hover:text-gray-600">Courses</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}`} className="hover:text-gray-600 truncate max-w-[100px]">
            {course?.title ?? '…'}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}/modules`} className="hover:text-gray-600">Modules</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600 truncate max-w-[100px]">{module?.title ?? '…'}</span>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600">Assignments</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}/modules/${moduleId}/lessons`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> {module?.title ?? 'Module'}
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">Assignments</h1>
            <p className="text-sm text-gray-500">
              {assignments.length} assignment{assignments.length !== 1 ? 's' : ''} · {submissionCount} submissions · {gradedCount} graded
            </p>
          </div>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1" /> Add Assignment
          </Button>
        </div>
      </div>

      {/* Assignment List */}
      {assignments.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
          <ClipboardList className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-600">No assignments yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">
            Create assignments for students to submit and get graded on.
          </p>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Create First Assignment
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {assignments.map(assignment => (
            <Card key={assignment.id} className="border shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-xl bg-orange-50 flex items-center justify-center shrink-0">
                    <ClipboardList className="h-5 w-5 text-orange-600" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-gray-900 text-sm">{assignment.title}</h3>
                      {assignment.dueDate && isOverdue(assignment.dueDate) && (
                        <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">Overdue</Badge>
                      )}
                      {assignment.dueDate && isDueSoon(assignment.dueDate) && !isOverdue(assignment.dueDate) && (
                        <Badge variant="outline" className="text-xs bg-orange-50 text-orange-700 border-orange-200">Due soon</Badge>
                      )}
                    </div>

                    {assignment.description && (
                      <p className="text-xs text-gray-500 mb-2 line-clamp-2">{assignment.description}</p>
                    )}

                    <div className="flex items-center gap-4 text-xs text-gray-400 flex-wrap">
                      {assignment.dueDate && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Due {formatDate(assignment.dueDate)}
                        </span>
                      )}
                      {assignment.totalMarks && (
                        <span className="flex items-center gap-1">
                          <Award className="h-3 w-3" /> {assignment.totalMarks} marks
                        </span>
                      )}
                      {assignment.fileUrl && (
                        
                         <a href={assignment.fileUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <FileText className="h-3 w-3" /> Brief
                        </a>
                      )}
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {assignment.submissionCount ?? 0} submitted
                        {(assignment.gradedCount ?? 0) > 0 && ` · ${assignment.gradedCount} graded`}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs gap-1 hidden sm:flex"
                      onClick={() => setViewSubmissions(assignment)}
                    >
                      <Eye className="h-3.5 w-3.5" /> Submissions
                    </Button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-44">
                        <DropdownMenuItem
                          onClick={() => setViewSubmissions(assignment)}
                          className="cursor-pointer"
                        >
                          <Users className="h-4 w-4 mr-2" /> Submissions
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          onClick={() => setEditAssignment(assignment)}
                          className="cursor-pointer"
                        >
                          <Edit className="h-4 w-4 mr-2" /> Edit
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => handleDelete(assignment.id)}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                          disabled={deletingId === assignment.id}
                        >
                          {deletingId === assignment.id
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

      {/* ── Create Dialog ─────────────────────────────────────────────── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Assignment</DialogTitle>
            <DialogDescription>
              Add a new assignment to <span className="font-medium">{module?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <AssignmentForm
            moduleId={moduleId}
            onSave={handleCreate}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ───────────────────────────────────────────────── */}
      <Dialog open={!!editAssignment} onOpenChange={open => { if (!open) setEditAssignment(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Assignment</DialogTitle>
            <DialogDescription>Update the assignment details.</DialogDescription>
          </DialogHeader>
          {editAssignment && (
            <AssignmentForm
              moduleId={moduleId}
              initial={editAssignment}
              onSave={handleUpdate}
              onCancel={() => setEditAssignment(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Submissions Dialog ─────────────────────────────────────────── */}
      <Dialog
        open={!!viewSubmissions}
        onOpenChange={open => { if (!open) { setViewSubmissions(null); setSubmissions([]) } }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submissions — {viewSubmissions?.title}</DialogTitle>
            <DialogDescription>
              {submissions.length} submission{submissions.length !== 1 ? 's' : ''}
              {viewSubmissions?.totalMarks && ` · ${viewSubmissions.totalMarks} marks total`}
            </DialogDescription>
          </DialogHeader>

          {submissionsLoading ? (
            <div className="space-y-3 py-2">
              {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
            </div>
          ) : submissions.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ClipboardList className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-medium">No submissions yet</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-gray-50">
                  <TableRow>
                    <TableHead className="font-semibold">Student</TableHead>
                    <TableHead className="font-semibold">Submitted</TableHead>
                    <TableHead className="font-semibold">File</TableHead>
                    <TableHead className="font-semibold">Grade</TableHead>
                    <TableHead className="font-semibold text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {submissions.map(sub => (
                    <TableRow key={sub.id} className="hover:bg-gray-50">
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium text-gray-900">
                            {sub.user?.firstName
                              ? `${sub.user.firstName} ${sub.user.lastName ?? ''}`
                              : sub.user?.email}
                          </p>
                          <p className="text-xs text-gray-500">{sub.user?.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-gray-600">{formatDateTime(sub.submittedAt)}</span>
                      </TableCell>
                      <TableCell>
                        {sub.fileUrl ? (
                          
                            <a href={sub.fileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs text-blue-600 hover:underline flex items-center gap-1"
                          >
                            <Download className="h-3 w-3" /> Download
                          </a>
                        ) : (
                          <span className="text-xs text-gray-400">No file</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {sub.grade !== undefined && sub.grade !== null ? (
                          <div>
                            <span className="text-sm font-semibold text-gray-900">{sub.grade}</span>
                            {viewSubmissions?.totalMarks && (
                              <span className="text-xs text-gray-500 ml-1">
                                / {viewSubmissions.totalMarks}
                                ({((sub.grade / viewSubmissions.totalMarks) * 100).toFixed(0)}%)
                              </span>
                            )}
                            {sub.feedback && (
                              <p className="text-xs text-gray-400 mt-0.5 truncate max-w-[120px]">{sub.feedback}</p>
                            )}
                          </div>
                        ) : (
                          <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">
                            Ungraded
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => setGradeSubmission(sub)}
                        >
                          <Award className="h-3.5 w-3.5 mr-1" />
                          {sub.grade !== undefined && sub.grade !== null ? 'Re-grade' : 'Grade'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* ── Grade Dialog ──────────────────────────────────────────────── */}
      <Dialog open={!!gradeSubmission} onOpenChange={open => { if (!open) setGradeSubmission(null) }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Grade Submission</DialogTitle>
            <DialogDescription>
              Enter a score and optional feedback for this submission.
            </DialogDescription>
          </DialogHeader>
          {gradeSubmission && (
            <GradeForm
              submission={gradeSubmission}
              totalMarks={viewSubmissions?.totalMarks}
              onSave={handleGrade}
              onCancel={() => setGradeSubmission(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
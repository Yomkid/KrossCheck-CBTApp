'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseInstructor } from '@/lib/services/courses.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  ArrowLeft, Plus, Trash, Loader2, AlertCircle,
  ChevronRight, RefreshCw, Users, Shield,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

const INSTRUCTOR_ROLES = ['INSTRUCTOR', 'TEACHING_ASSISTANT', 'REVIEWER', 'CREATOR']

export default function CourseInstructorsPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]         = useState<Course | null>(null)
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [addOpen, setAddOpen]       = useState(false)
  const [saving, setSaving]         = useState(false)
  const [removingId, setRemovingId] = useState<string | null>(null)

  // Add form
  const [userId, setUserId]     = useState('')
  const [role, setRole]         = useState('INSTRUCTOR')
  const [formError, setFormError] = useState('')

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

  useEffect(() => { fetchCourse() }, [activeOrg?.id, courseId, retryCount])

  const handleAdd = async () => {
    if (!userId.trim()) { setFormError('User ID is required'); return }
    if (!activeOrg?.id) return
    setFormError('')
    setSaving(true)
    try {
      await coursesService.addInstructor(courseId, activeOrg.id, {
        userId: userId.trim(),
        role,
      })
      toast({ title: 'Instructor added' })
      setAddOpen(false)
      setUserId('')
      setRole('INSTRUCTOR')
      fetchCourse()
    } catch (err: any) {
      toast({
        title: 'Failed to add instructor',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleRemove = async (instructorUserId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Remove this instructor from the course?')) return
    setRemovingId(instructorUserId)
    try {
      await coursesService.removeInstructor(courseId, activeOrg.id, instructorUserId)
      toast({ title: 'Instructor removed' })
      fetchCourse()
    } catch (err: any) {
      toast({
        title: 'Failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setRemovingId(null)
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="p-6 max-w-2xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error ?? 'Course not found'}</p>
          <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
            <RefreshCw className="h-4 w-4 mr-2" /> Retry
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-2xl mx-auto space-y-6">

      {/* Breadcrumb + Header */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-xs text-gray-400">
          <Link href="/dashboard/courses" className="hover:text-gray-600">Courses</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}`} className="hover:text-gray-600 truncate max-w-[140px]">
            {course.title}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600">Instructors</span>
        </div>

        <div className="flex items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Back
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">Instructors</h1>
            <p className="text-sm text-gray-500">{course.instructors?.length ?? 0} instructor{(course.instructors?.length ?? 0) !== 1 ? 's' : ''}</p>
          </div>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Instructor
          </Button>
        </div>
      </div>

      {/* Instructor List */}
      {(course.instructors?.length ?? 0) === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
          <Users className="h-10 w-10 text-gray-300 mx-auto mb-3" />
          <p className="font-medium text-gray-600">No instructors yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-4">Add instructors to help manage and teach this course</p>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add First Instructor
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {course.instructors.map(instructor => (
            <Card key={instructor.id} className="border-0 shadow-sm">
              <CardContent className="p-4">
                <div className="flex items-center gap-4">
                  <div className="h-11 w-11 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                    <span className="text-sm font-bold text-blue-700">
                      {instructor.user?.firstName?.[0] ?? instructor.user?.email?.[0]?.toUpperCase() ?? '?'}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 text-sm">
                      {instructor.user?.firstName
                        ? `${instructor.user.firstName} ${instructor.user.lastName ?? ''}`
                        : instructor.user?.email ?? 'Unknown user'}
                    </p>
                    <p className="text-xs text-gray-500">{instructor.user?.email}</p>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <Badge
                      variant="outline"
                      className={`text-xs ${
                        instructor.role === 'CREATOR'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}
                    >
                      <Shield className="h-3 w-3 mr-1" />
                      {instructor.role ?? 'Instructor'}
                    </Badge>

                    {instructor.role !== 'CREATOR' && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 text-gray-400 hover:text-red-600 hover:bg-red-50"
                        onClick={() => handleRemove(instructor.userId)}
                        disabled={removingId === instructor.userId}
                      >
                        {removingId === instructor.userId
                          ? <Loader2 className="h-4 w-4 animate-spin" />
                          : <Trash className="h-4 w-4" />}
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Add Instructor Dialog ──────────────────────────────────────── */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Instructor</DialogTitle>
            <DialogDescription>
              Add a user as an instructor for <span className="font-medium">{course.title}</span>
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">User ID <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Paste the user's ID"
                value={userId}
                onChange={e => { setUserId(e.target.value); setFormError('') }}
                className={formError ? 'border-red-400' : ''}
              />
              {formError && <p className="text-xs text-red-500">{formError}</p>}
            </div>

            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Role</Label>
              <Select value={role} onValueChange={setRole}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {INSTRUCTOR_ROLES.filter(r => r !== 'CREATOR').map(r => (
                    <SelectItem key={r} value={r}>{r.replace(/_/g, ' ')}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setAddOpen(false)} disabled={saving}>Cancel</Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleAdd} disabled={saving}>
                {saving
                  ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Adding…</>
                  : 'Add Instructor'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
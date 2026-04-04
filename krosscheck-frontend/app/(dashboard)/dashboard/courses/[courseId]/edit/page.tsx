'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseLevel, CourseStatus, UpdateCourseDto } from '@/lib/services/courses.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/system/badge'
import { Textarea } from '@/components/system/textarea'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import {
  ArrowLeft, Loader2, DollarSign, Clock, Users,
  Lock, Star, Save, AlertCircle, RefreshCw,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Section + Field wrappers (same as create page) ─────────────────────────

function Section({ title, description, children }: {
  title: string
  description?: string
  children: React.ReactNode
}) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-semibold">{title}</CardTitle>
        {description && <CardDescription className="text-sm">{description}</CardDescription>}
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  )
}

function Field({ label, hint, required, children }: {
  label: string
  hint?: string
  required?: boolean
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-gray-500">{hint}</p>}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function EditCoursePage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [loading, setLoading]   = useState(true)
  const [saving, setSaving]     = useState(false)
  const [error, setError]       = useState<string | null>(null)
  const [errors, setErrors]     = useState<Record<string, string>>({})

  // Form state — pre-filled from API
  const [title, setTitle]               = useState('')
  const [description, setDescription]   = useState('')
  const [thumbnail, setThumbnail]       = useState('')
  const [level, setLevel]               = useState<CourseLevel | ''>('')
  const [duration, setDuration]         = useState('')
  const [price, setPrice]               = useState('')
  const [status, setStatus]             = useState<CourseStatus>(CourseStatus.DRAFT)
  const [isFeatured, setIsFeatured]     = useState(false)
  const [isPrivate, setIsPrivate]       = useState(false)
  const [enrollmentLimit, setEnrollmentLimit] = useState('')
  const [accessDuration, setAccessDuration]   = useState('')
  const [certificateId, setCertificateId]     = useState('')
  const [finalExamId, setFinalExamId]         = useState('')

  // ── Fetch current course ──────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      if (!activeOrg?.id || !courseId) return
      setLoading(true)
      setError(null)
      try {
        const course = await coursesService.getOne(courseId, activeOrg.id)
        // Populate all fields
        setTitle(course.title ?? '')
        setDescription(course.description ?? '')
        setThumbnail(course.thumbnail ?? '')
        setLevel((course.level as CourseLevel) ?? '')
        setDuration(course.duration?.toString() ?? '')
        setPrice(course.price?.toString() ?? '')
        setStatus(course.status ?? CourseStatus.DRAFT)
        setIsFeatured(course.isFeatured ?? false)
        setIsPrivate(course.isPrivate ?? false)
        setEnrollmentLimit(course.enrollmentLimit?.toString() ?? '')
        setAccessDuration(course.accessDuration?.toString() ?? '')
        setCertificateId(course.certificateId ?? '')
        setFinalExamId(course.finalExamId ?? '')
      } catch (err: any) {
        setError(err.response?.data?.message || err.message || 'Failed to load course')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [activeOrg?.id, courseId])

  // ── Validation ────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (title.trim().length < 3) e.title = 'At least 3 characters'
    if (price && isNaN(Number(price))) e.price = 'Must be a valid number'
    if (price && Number(price) < 0) e.price = 'Cannot be negative'
    if (duration && (isNaN(Number(duration)) || Number(duration) < 0))
      e.duration = 'Must be a positive number'
    if (enrollmentLimit && (isNaN(Number(enrollmentLimit)) || Number(enrollmentLimit) < 1))
      e.enrollmentLimit = 'Must be at least 1'
    if (accessDuration && (isNaN(Number(accessDuration)) || Number(accessDuration) < 1))
      e.accessDuration = 'Must be at least 1 day'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  // ── Submit ────────────────────────────────────────────────────────────

  const handleSubmit = async () => {
    if (!activeOrg?.id) return
    if (!validate()) {
      toast({ title: 'Please fix the errors before saving', variant: 'destructive' })
      return
    }
    setSaving(true)
    try {
      const dto: UpdateCourseDto = {
        title: title.trim(),
        description: description.trim() || undefined,
        thumbnail: thumbnail.trim() || undefined,
        level: level || undefined,
        duration: duration ? Number(duration) : undefined,
        price: price ? Number(price) : undefined,
        status,
        isFeatured,
        isPrivate,
        enrollmentLimit: enrollmentLimit ? Number(enrollmentLimit) : undefined,
        accessDuration: accessDuration ? Number(accessDuration) : undefined,
        certificateId: certificateId.trim() || undefined,
        finalExamId: finalExamId.trim() || undefined,
      }
      await coursesService.update(courseId, activeOrg.id, dto)
      toast({ title: 'Course updated successfully' })
      router.push(`/dashboard/courses/${courseId}`)
    } catch (err: any) {
      toast({
        title: 'Failed to update course',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  // ── Loading / Error states ────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-64 rounded-xl" />
          </div>
          <div className="space-y-4">
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <div className="flex gap-3 justify-center">
            <Button
              onClick={() => window.location.reload()}
              variant="outline"
              className="border-red-300 text-red-700"
            >
              <RefreshCw className="h-4 w-4 mr-2" /> Retry
            </Button>
            <Link href={`/dashboard/courses/${courseId}`}>
              <Button variant="ghost">Back to Course</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href={`/dashboard/courses/${courseId}`}>
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Edit Course</h1>
          <p className="text-sm text-gray-500 mt-0.5">Update the course details below</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left column ─────────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          <Section title="Basic Information" description="Core details about your course">

            <Field label="Title" required hint="At least 3 characters">
              <Input
                placeholder="e.g. Complete Web Development Bootcamp"
                value={title}
                onChange={e => {
                  setTitle(e.target.value)
                  if (errors.title) setErrors(p => ({ ...p, title: '' }))
                }}
                className={errors.title ? 'border-red-400 focus-visible:ring-red-400' : ''}
              />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
            </Field>

            <Field label="Description" hint="Describe what students will learn">
              <Textarea
                placeholder="Provide a detailed description..."
                value={description}
                onChange={e => setDescription(e.target.value)}
                rows={5}
                className="resize-none"
              />
            </Field>

            <Field label="Thumbnail URL" hint="Paste a URL to an image for the course cover">
              <Input
                placeholder="https://example.com/course-thumbnail.jpg"
                value={thumbnail}
                onChange={e => setThumbnail(e.target.value)}
              />
              {thumbnail && (
                <div className="mt-2 rounded-lg overflow-hidden border w-full max-w-xs">
                  <img
                    src={thumbnail}
                    alt="Thumbnail preview"
                    className="w-full h-32 object-cover"
                    onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                </div>
              )}
            </Field>

          </Section>

          <Section title="Course Details" description="Level, duration, and pricing">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <Field label="Difficulty Level">
                <Select value={level} onValueChange={v => setLevel(v as CourseLevel)}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select level" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={CourseLevel.BEGINNER}>Beginner</SelectItem>
                    <SelectItem value={CourseLevel.INTERMEDIATE}>Intermediate</SelectItem>
                    <SelectItem value={CourseLevel.ADVANCED}>Advanced</SelectItem>
                    <SelectItem value={CourseLevel.EXPERT}>Expert</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field label="Duration (minutes)" hint="Total estimated duration">
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="e.g. 480"
                    value={duration}
                    onChange={e => {
                      setDuration(e.target.value)
                      if (errors.duration) setErrors(p => ({ ...p, duration: '' }))
                    }}
                    className={`pl-9 ${errors.duration ? 'border-red-400' : ''}`}
                    type="number"
                    min={0}
                  />
                </div>
                {errors.duration && <p className="text-xs text-red-500 mt-1">{errors.duration}</p>}
              </Field>

              <Field label="Price (₦)" hint="Set 0 for free">
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="0"
                    value={price}
                    onChange={e => {
                      setPrice(e.target.value)
                      if (errors.price) setErrors(p => ({ ...p, price: '' }))
                    }}
                    className={`pl-9 ${errors.price ? 'border-red-400' : ''}`}
                    type="number"
                    min={0}
                  />
                </div>
                {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
              </Field>

              <Field label="Access Duration (days)" hint="Leave blank for unlimited">
                <Input
                  placeholder="e.g. 365"
                  value={accessDuration}
                  onChange={e => {
                    setAccessDuration(e.target.value)
                    if (errors.accessDuration) setErrors(p => ({ ...p, accessDuration: '' }))
                  }}
                  className={errors.accessDuration ? 'border-red-400' : ''}
                  type="number"
                  min={1}
                />
                {errors.accessDuration && <p className="text-xs text-red-500 mt-1">{errors.accessDuration}</p>}
              </Field>

              <Field label="Enrollment Limit" hint="Leave blank for unlimited">
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="e.g. 100"
                    value={enrollmentLimit}
                    onChange={e => {
                      setEnrollmentLimit(e.target.value)
                      if (errors.enrollmentLimit) setErrors(p => ({ ...p, enrollmentLimit: '' }))
                    }}
                    className={`pl-9 ${errors.enrollmentLimit ? 'border-red-400' : ''}`}
                    type="number"
                    min={1}
                  />
                </div>
                {errors.enrollmentLimit && <p className="text-xs text-red-500 mt-1">{errors.enrollmentLimit}</p>}
              </Field>

            </div>
          </Section>

          <Section title="Advanced" description="Certificate and exam linking">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Certificate ID" hint="Link an existing certificate template">
                <Input
                  placeholder="Certificate ID"
                  value={certificateId}
                  onChange={e => setCertificateId(e.target.value)}
                />
              </Field>
              <Field label="Final Exam ID" hint="Link an existing exam as final assessment">
                <Input
                  placeholder="Exam ID"
                  value={finalExamId}
                  onChange={e => setFinalExamId(e.target.value)}
                />
              </Field>
            </div>
          </Section>

        </div>

        {/* ── Right column ─────────────────────────────────────────────── */}
        <div className="space-y-6">

          <Section title="Publish Settings">
            <Field label="Status">
              <Select value={status} onValueChange={v => setStatus(v as CourseStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CourseStatus.DRAFT}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-yellow-400" /> Draft
                    </div>
                  </SelectItem>
                  <SelectItem value={CourseStatus.PUBLISHED}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-green-400" /> Published
                    </div>
                  </SelectItem>
                  <SelectItem value={CourseStatus.ARCHIVED}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-gray-400" /> Archived
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Section>

          <Section title="Visibility & Access">
            <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-yellow-100 flex items-center justify-center">
                  <Star className="h-4 w-4 text-yellow-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Featured</p>
                  <p className="text-xs text-gray-500">Highlight on the catalogue</p>
                </div>
              </div>
              <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
            </div>

            <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-lg bg-red-100 flex items-center justify-center">
                  <Lock className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-800">Private</p>
                  <p className="text-xs text-gray-500">Only enrolled members can access</p>
                </div>
              </div>
              <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
            </div>
          </Section>

          {/* Live summary */}
          <Card className="border-0 shadow-sm bg-blue-50/50">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide">Summary</p>
              <div className="space-y-1.5 text-sm">
                {[
                  { label: 'Level',      value: level || '—' },
                  { label: 'Duration',   value: duration ? `${duration} min` : '—' },
                  { label: 'Price',      value: price ? `₦${Number(price).toLocaleString()}` : 'Free' },
                  { label: 'Visibility', value: isPrivate ? 'Private' : 'Public' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between">
                    <span className="text-gray-600">{label}</span>
                    <span className="font-medium text-gray-800">{value}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="space-y-2">
            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={handleSubmit}
              disabled={saving}
            >
              {saving
                ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
                : <><Save className="h-4 w-4 mr-2" /> Save Changes</>}
            </Button>
            <Link href={`/dashboard/courses/${courseId}`} className="block">
              <Button variant="ghost" className="w-full" disabled={saving}>
                Cancel
              </Button>
            </Link>
          </div>

        </div>
      </div>
    </div>
  )
}
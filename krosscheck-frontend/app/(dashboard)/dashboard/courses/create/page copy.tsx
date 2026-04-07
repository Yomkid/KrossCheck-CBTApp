'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, CourseLevel, CourseStatus, CreateCourseDto } from '@/lib/services/courses.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/system/card'
import { Badge } from '@/components/ui/badge'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/system/switch'
import { Label } from '@/components/ui/label'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select'
import {
  ArrowLeft, BookOpen, Loader2, DollarSign,
  Clock, Users, Lock, Star, Save,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Section wrapper ────────────────────────────────────────────────────────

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

// ── Field wrapper ──────────────────────────────────────────────────────────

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

export default function CreateCoursePage() {
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Form state
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [thumbnail, setThumbnail] = useState('')
  const [level, setLevel] = useState<CourseLevel | ''>('')
  const [duration, setDuration] = useState('')
  const [price, setPrice] = useState('')
  const [status, setStatus] = useState<CourseStatus>(CourseStatus.DRAFT)
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)
  const [enrollmentLimit, setEnrollmentLimit] = useState('')
  const [accessDuration, setAccessDuration] = useState('')
  const [certificateId, setCertificateId] = useState('')
  const [finalExamId, setFinalExamId] = useState('')

  // ── Validation ─────────────────────────────────────────────────────────

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!title.trim()) {
      newErrors.title = 'Title is required'
    } else if (title.trim().length < 3) {
      newErrors.title = 'Title must be at least 3 characters'
    }

    if (price && isNaN(Number(price))) {
      newErrors.price = 'Price must be a valid number'
    }

    if (price && Number(price) < 0) {
      newErrors.price = 'Price cannot be negative'
    }

    if (duration && (isNaN(Number(duration)) || Number(duration) < 0)) {
      newErrors.duration = 'Duration must be a positive number'
    }

    if (enrollmentLimit && (isNaN(Number(enrollmentLimit)) || Number(enrollmentLimit) < 1)) {
      newErrors.enrollmentLimit = 'Enrollment limit must be at least 1'
    }

    if (accessDuration && (isNaN(Number(accessDuration)) || Number(accessDuration) < 1)) {
      newErrors.accessDuration = 'Access duration must be at least 1 day'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ── Submit ─────────────────────────────────────────────────────────────

  const handleSubmit = async (submitStatus: CourseStatus) => {
    if (!activeOrg?.id) return
    if (!validate()) {
      toast({ title: 'Please fix the errors before saving', variant: 'destructive' })
      return
    }

    setSaving(true)
    try {
      const dto: CreateCourseDto = {
        title: title.trim(),
        description: description.trim() || undefined,
        thumbnail: thumbnail.trim() || undefined,
        level: level || undefined,
        duration: duration ? Number(duration) : undefined,
        price: price ? Number(price) : undefined,
        status: submitStatus,
        isFeatured,
        isPrivate,
        enrollmentLimit: enrollmentLimit ? Number(enrollmentLimit) : undefined,
        accessDuration: accessDuration ? Number(accessDuration) : undefined,
        certificateId: certificateId.trim() || undefined,
        finalExamId: finalExamId.trim() || undefined,
      }

      const created = await coursesService.create(activeOrg.id, dto)

      toast({
        title: submitStatus === CourseStatus.PUBLISHED ? 'Course published!' : 'Course saved as draft',
        description: `"${created.title}" has been created.`,
      })

      router.push(`/dashboard/courses/${created.id}`)
    } catch (err: any) {
      console.error(err)
      toast({
        title: 'Failed to create course',
        description: err.response?.data?.message || err.message || 'Please try again',
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/dashboard/courses">
          <Button variant="ghost" size="sm" className="gap-2">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Create Course</h1>
          <p className="text-sm text-gray-500 mt-0.5">Fill in the details below to create a new course</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left column (main fields) ───────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Basic Info */}
          <Section title="Basic Information" description="Core details about your course">

            <Field label="Title" required hint="Keep it clear and descriptive (min 3 characters)">
              <Input
                placeholder="e.g. Complete Web Development Bootcamp"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (errors.title) setErrors(prev => ({ ...prev, title: '' }))
                }}
                className={errors.title ? 'border-red-400 focus-visible:ring-red-400' : ''}
              />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
            </Field>

            <Field label="Description" hint="Describe what students will learn in this course">
              <Textarea
                placeholder="Provide a detailed description of the course content, goals, and outcomes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="resize-none"
              />
            </Field>

            <Field label="Thumbnail URL" hint="Paste a URL to an image for the course cover">
              <Input
                placeholder="https://example.com/course-thumbnail.jpg"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
              />
              {thumbnail && (
                <div className="mt-2 rounded-lg overflow-hidden border w-full max-w-xs">
                  <img
                    src={thumbnail}
                    alt="Thumbnail preview"
                    className="w-full h-32 object-cover"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }}
                  />
                </div>
              )}
            </Field>

          </Section>

          {/* Course Details */}
          <Section title="Course Details" description="Level, duration, and pricing">

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

              <Field label="Difficulty Level">
                <Select value={level} onValueChange={(v) => setLevel(v as CourseLevel)}>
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
                    onChange={(e) => {
                      setDuration(e.target.value)
                      if (errors.duration) setErrors(prev => ({ ...prev, duration: '' }))
                    }}
                    className={`pl-9 ${errors.duration ? 'border-red-400' : ''}`}
                    type="number"
                    min={0}
                  />
                </div>
                {errors.duration && <p className="text-xs text-red-500 mt-1">{errors.duration}</p>}
              </Field>

              <Field label="Price (₦)" hint="Set 0 for a free course">
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="0"
                    value={price}
                    onChange={(e) => {
                      setPrice(e.target.value)
                      if (errors.price) setErrors(prev => ({ ...prev, price: '' }))
                    }}
                    className={`pl-9 ${errors.price ? 'border-red-400' : ''}`}
                    type="number"
                    min={0}
                  />
                </div>
                {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
              </Field>

              <Field label="Access Duration (days)" hint="Leave blank for unlimited access">
                <Input
                  placeholder="e.g. 365"
                  value={accessDuration}
                  onChange={(e) => {
                    setAccessDuration(e.target.value)
                    if (errors.accessDuration) setErrors(prev => ({ ...prev, accessDuration: '' }))
                  }}
                  className={errors.accessDuration ? 'border-red-400' : ''}
                  type="number"
                  min={1}
                />
                {errors.accessDuration && <p className="text-xs text-red-500 mt-1">{errors.accessDuration}</p>}
              </Field>

              <Field label="Enrollment Limit" hint="Leave blank for unlimited enrollments">
                <div className="relative">
                  <Users className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="e.g. 100"
                    value={enrollmentLimit}
                    onChange={(e) => {
                      setEnrollmentLimit(e.target.value)
                      if (errors.enrollmentLimit) setErrors(prev => ({ ...prev, enrollmentLimit: '' }))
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

          {/* Advanced */}
          <Section title="Advanced" description="Certificate and exam linking">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Certificate ID" hint="Link an existing certificate template">
                <Input
                  placeholder="Certificate ID"
                  value={certificateId}
                  onChange={(e) => setCertificateId(e.target.value)}
                />
              </Field>
              <Field label="Final Exam ID" hint="Link an existing exam as the final assessment">
                <Input
                  placeholder="Exam ID"
                  value={finalExamId}
                  onChange={(e) => setFinalExamId(e.target.value)}
                />
              </Field>
            </div>
          </Section>

        </div>

        {/* ── Right column (settings + actions) ──────────────────────── */}
        <div className="space-y-6">

          {/* Publish Settings */}
          <Section title="Publish Settings">
            <Field label="Status">
              <Select value={status} onValueChange={(v) => setStatus(v as CourseStatus)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={CourseStatus.DRAFT}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-yellow-400" />
                      Draft
                    </div>
                  </SelectItem>
                  <SelectItem value={CourseStatus.PUBLISHED}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-green-400" />
                      Published
                    </div>
                  </SelectItem>
                  <SelectItem value={CourseStatus.ARCHIVED}>
                    <div className="flex items-center gap-2">
                      <div className="h-2 w-2 rounded-full bg-gray-400" />
                      Archived
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </Field>
          </Section>

          {/* Visibility */}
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

          {/* Summary */}
          <Card className="border-0 shadow-sm bg-blue-50/50">
            <CardContent className="p-4 space-y-2">
              <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide">Summary</p>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Level</span>
                  <span className="font-medium text-gray-800">{level || '—'}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration</span>
                  <span className="font-medium text-gray-800">
                    {duration ? `${duration} min` : '—'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Price</span>
                  <span className="font-medium text-gray-800">
                    {price ? `₦${Number(price).toLocaleString()}` : 'Free'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Visibility</span>
                  <Badge variant="outline" className="text-xs">
                    {isPrivate ? 'Private' : 'Public'}
                  </Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <div className="space-y-2">
            <Button
              className="w-full bg-blue-600 hover:bg-blue-700"
              onClick={() => handleSubmit(status)}
              disabled={saving}
            >
              {saving ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Saving…</>
              ) : (
                <><Save className="h-4 w-4 mr-2" /> Save Course</>
              )}
            </Button>

            {status !== CourseStatus.PUBLISHED && (
              <Button
                variant="outline"
                className="w-full border-green-300 text-green-700 hover:bg-green-50"
                onClick={() => handleSubmit(CourseStatus.PUBLISHED)}
                disabled={saving}
              >
                {saving ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Publishing…</>
                ) : (
                  'Save & Publish'
                )}
              </Button>
            )}

            <Link href="/dashboard/courses" className="block">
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
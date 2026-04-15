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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/system/select'
import {
  ArrowLeft, Loader2, DollarSign, Clock, Users,
  Lock, Star, Save, AlertCircle, RefreshCw,
  Globe, BookOpen, MessageCircle, HelpCircle, Award, Download,
  Info, Settings, FileText, Video,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Section + Field wrappers ────────────────────────────────────────────────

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

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [activeTab, setActiveTab] = useState('basic')
  const [error, setError] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  // ── Form state (ALL fields from create page) ──────────────────────────────

  // Basic Info
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [description, setDescription] = useState('')
  const [language, setLanguage] = useState('en')
  const [thumbnail, setThumbnail] = useState('')
  const [videoPreviewUrl, setVideoPreviewUrl] = useState('')

  // Content
  const [level, setLevel] = useState<CourseLevel | ''>('')
  const [duration, setDuration] = useState('')
  const [estimatedHours, setEstimatedHours] = useState('')
  const [learningObjectives, setLearningObjectives] = useState<string[]>([])
  const [objectivesInput, setObjectivesInput] = useState('')
  const [requirements, setRequirements] = useState<string[]>([])
  const [requirementsInput, setRequirementsInput] = useState('')
  const [targetAudience, setTargetAudience] = useState('')

  // Settings
  const [status, setStatus] = useState<CourseStatus>(CourseStatus.DRAFT)
  const [isFeatured, setIsFeatured] = useState(false)
  const [isPrivate, setIsPrivate] = useState(false)
  const [isPublic, setIsPublic] = useState(false)
  const [hasDiscussions, setHasDiscussions] = useState(true)
  const [hasQA, setHasQA] = useState(true)
  const [hasCertificate, setHasCertificate] = useState(false)
  const [hasDownloadables, setHasDownloadables] = useState(false)

  // Pricing & Access
  const [price, setPrice] = useState('')
  const [enrollmentLimit, setEnrollmentLimit] = useState('')
  const [accessDuration, setAccessDuration] = useState('')
  const [certificateId, setCertificateId] = useState('')
  const [finalExamId, setFinalExamId] = useState('')

  // ── Helpers for array fields ────────────────────────────────────────────

  const addObjective = () => {
    if (objectivesInput.trim()) {
      setLearningObjectives([...learningObjectives, objectivesInput.trim()])
      setObjectivesInput('')
    }
  }

  const removeObjective = (index: number) => {
    setLearningObjectives(learningObjectives.filter((_, i) => i !== index))
  }

  const addRequirement = () => {
    if (requirementsInput.trim()) {
      setRequirements([...requirements, requirementsInput.trim()])
      setRequirementsInput('')
    }
  }

  const removeRequirement = (index: number) => {
    setRequirements(requirements.filter((_, i) => i !== index))
  }

  // ── Fetch current course ──────────────────────────────────────────────

  useEffect(() => {
    const load = async () => {
      if (!activeOrg?.id || !courseId) return
      setLoading(true)
      setError(null)
      try {
        const course = await coursesService.getOne(courseId, activeOrg.id)
        
        // Populate ALL fields
        setTitle(course.title ?? '')
        setSubtitle(course.subtitle ?? '')
        setDescription(course.description ?? '')
        setLanguage(course.language ?? 'en')
        setThumbnail(course.thumbnail ?? '')
        setVideoPreviewUrl(course.videoPreviewUrl ?? '')
        setLevel((course.level as CourseLevel) ?? '')
        setDuration(course.duration?.toString() ?? '')
        setEstimatedHours(course.estimatedHours?.toString() ?? '')
        setLearningObjectives(course.learningObjectives ?? [])
        setRequirements(course.requirements ?? [])
        setTargetAudience(course.targetAudience ?? '')
        setStatus(course.status ?? CourseStatus.DRAFT)
        setIsFeatured(course.isFeatured ?? false)
        setIsPrivate(course.isPrivate ?? false)
        setIsPublic(course.isPublic ?? false)
        setHasDiscussions(course.hasDiscussions ?? true)
        setHasQA(course.hasQA ?? true)
        setHasCertificate(course.hasCertificate ?? false)
        setHasDownloadables(course.hasDownloadables ?? false)
        setPrice(course.price?.toString() ?? '')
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
    if (estimatedHours && (isNaN(Number(estimatedHours)) || Number(estimatedHours) < 0))
      e.estimatedHours = 'Must be a positive number'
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
        // Basic Info
        title: title.trim(),
        subtitle: subtitle.trim() || undefined,
        description: description.trim() || undefined,
        language: language || 'en',
        thumbnail: thumbnail.trim() || undefined,
        videoPreviewUrl: videoPreviewUrl.trim() || undefined,
        
        // Content
        level: level || undefined,
        duration: duration ? Number(duration) : undefined,
        estimatedHours: estimatedHours ? Number(estimatedHours) : undefined,
        learningObjectives: learningObjectives.length > 0 ? learningObjectives : undefined,
        requirements: requirements.length > 0 ? requirements : undefined,
        targetAudience: targetAudience.trim() || undefined,
        
        // Settings
        status,
        isFeatured,
        isPrivate,
        isPublic,
        hasDiscussions,
        hasQA,
        hasCertificate,
        hasDownloadables,
        
        // Pricing & Access
        price: price ? Number(price) : undefined,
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
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-8 w-48" />
        </div>
        <div className="grid grid-cols-1 gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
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
    <div className="p-3 sm:p-4 md:p-6 max-w-6xl mx-auto space-y-6">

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

      {/* Tabs Navigation */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4 lg:w-auto lg:inline-flex">
          <TabsTrigger value="basic" className="gap-2">
            <Info className="h-4 w-4" /> Basic
          </TabsTrigger>
          <TabsTrigger value="content" className="gap-2">
            <BookOpen className="h-4 w-4" /> Content
          </TabsTrigger>
          <TabsTrigger value="settings" className="gap-2">
            <Settings className="h-4 w-4" /> Settings
          </TabsTrigger>
          <TabsTrigger value="pricing" className="gap-2">
            <DollarSign className="h-4 w-4" /> Pricing
          </TabsTrigger>
        </TabsList>

        {/* ── TAB 1: BASIC INFORMATION ────────────────────────────────────── */}
        <TabsContent value="basic" className="space-y-6">
          <Section title="Basic Information" description="Core details about your course">
            <Field label="Course Title" required hint="Keep it clear and descriptive (min 3 characters)">
              <Input
                placeholder="e.g. Complete Web Development Bootcamp"
                value={title}
                onChange={(e) => {
                  setTitle(e.target.value)
                  if (errors.title) setErrors(prev => ({ ...prev, title: '' }))
                }}
                className={errors.title ? 'border-red-400' : ''}
              />
              {errors.title && <p className="text-xs text-red-500 mt-1">{errors.title}</p>}
            </Field>

            <Field label="Subtitle" hint="Short tagline shown under the title">
              <Input
                placeholder="e.g. Learn to build modern web applications from scratch"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
              />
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Language" hint="Primary language of instruction">
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger>
                    <Globe className="h-4 w-4 mr-2" />
                    <SelectValue placeholder="Select language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="es">Spanish</SelectItem>
                    <SelectItem value="fr">French</SelectItem>
                    <SelectItem value="de">German</SelectItem>
                    <SelectItem value="zh">Chinese</SelectItem>
                    <SelectItem value="ar">Arabic</SelectItem>
                    <SelectItem value="hi">Hindi</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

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
            </div>

            <Field label="Thumbnail URL" hint="Paste a URL to an image for the course cover">
              <Input
                placeholder="https://example.com/course-thumbnail.jpg"
                value={thumbnail}
                onChange={(e) => setThumbnail(e.target.value)}
              />
              {thumbnail && (
                <div className="mt-2 rounded-lg overflow-hidden border w-full max-w-xs">
                  <img src={thumbnail} alt="Thumbnail preview" className="w-full h-32 object-cover" />
                </div>
              )}
            </Field>

            <Field label="Preview Video URL" hint="YouTube or Vimeo URL for course trailer">
              <Input
                placeholder="https://www.youtube.com/watch?v=..."
                value={videoPreviewUrl}
                onChange={(e) => setVideoPreviewUrl(e.target.value)}
              />
            </Field>
          </Section>

          <div className="flex justify-end">
            <Button onClick={() => setActiveTab('content')}>
              Next: Content <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
            </Button>
          </div>
        </TabsContent>

        {/* ── TAB 2: CONTENT ──────────────────────────────────────────────── */}
        <TabsContent value="content" className="space-y-6">
          <Section title="Course Structure" description="Duration and organization">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Duration (minutes)" hint="Total video/watch time">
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

              <Field label="Estimated Hours" hint="Total estimated time to complete">
                <Input
                  placeholder="e.g. 40"
                  value={estimatedHours}
                  onChange={(e) => {
                    setEstimatedHours(e.target.value)
                    if (errors.estimatedHours) setErrors(prev => ({ ...prev, estimatedHours: '' }))
                  }}
                  className={errors.estimatedHours ? 'border-red-400' : ''}
                  type="number"
                  min={0}
                  step={0.5}
                />
                {errors.estimatedHours && <p className="text-xs text-red-500 mt-1">{errors.estimatedHours}</p>}
              </Field>
            </div>
          </Section>

          <Section title="Learning Objectives" description="What students will be able to do after completing this course">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Build full-stack web applications"
                  value={objectivesInput}
                  onChange={(e) => setObjectivesInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addObjective()}
                />
                <Button type="button" onClick={addObjective} variant="outline">Add</Button>
              </div>
              {learningObjectives.length > 0 && (
                <div className="space-y-2">
                  {learningObjectives.map((obj, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm">{obj}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeObjective(idx)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          <Section title="Requirements / Prerequisites" description="What students need to know before starting">
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input
                  placeholder="e.g. Basic understanding of HTML/CSS"
                  value={requirementsInput}
                  onChange={(e) => setRequirementsInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && addRequirement()}
                />
                <Button type="button" onClick={addRequirement} variant="outline">Add</Button>
              </div>
              {requirements.length > 0 && (
                <div className="space-y-2">
                  {requirements.map((req, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded-lg">
                      <span className="text-sm">{req}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeRequirement(idx)}
                        className="text-red-600 hover:text-red-700"
                      >
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Section>

          <Section title="Target Audience" description="Who is this course intended for?">
            <Textarea
              placeholder="e.g. Aspiring web developers, students looking to start a career in tech, professionals wanting to upskill..."
              value={targetAudience}
              onChange={(e) => setTargetAudience(e.target.value)}
              rows={3}
            />
          </Section>

          <div className="flex justify-between">
            <Button onClick={() => setActiveTab('basic')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <Button onClick={() => setActiveTab('settings')}>
              Next: Settings <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
            </Button>
          </div>
        </TabsContent>

        {/* ── TAB 3: SETTINGS ──────────────────────────────────────────────── */}
        <TabsContent value="settings" className="space-y-6">
          <Section title="Publication Settings">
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

          <Section title="Visibility & Promotion">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-yellow-100 flex items-center justify-center">
                    <Star className="h-4 w-4 text-yellow-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Featured Course</p>
                    <p className="text-xs text-gray-500">Highlight on the catalogue page</p>
                  </div>
                </div>
                <Switch checked={isFeatured} onCheckedChange={setIsFeatured} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-green-100 flex items-center justify-center">
                    <Globe className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Public Marketplace</p>
                    <p className="text-xs text-gray-500">Show this course in the public marketplace</p>
                  </div>
                </div>
                <Switch checked={isPublic} onCheckedChange={setIsPublic} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-red-100 flex items-center justify-center">
                    <Lock className="h-4 w-4 text-red-600" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">Private Course</p>
                    <p className="text-xs text-gray-500">Only enrolled members can access</p>
                  </div>
                </div>
                <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
              </div>
            </div>
          </Section>

          <Section title="Features & Community">
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <MessageCircle className="h-5 w-5 text-blue-600" />
                  <div>
                    <p className="text-sm font-medium">Discussions</p>
                    <p className="text-xs text-gray-500">Enable course discussion forum</p>
                  </div>
                </div>
                <Switch checked={hasDiscussions} onCheckedChange={setHasDiscussions} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <HelpCircle className="h-5 w-5 text-green-600" />
                  <div>
                    <p className="text-sm font-medium">Q&A Section</p>
                    <p className="text-xs text-gray-500">Allow students to ask questions</p>
                  </div>
                </div>
                <Switch checked={hasQA} onCheckedChange={setHasQA} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Award className="h-5 w-5 text-purple-600" />
                  <div>
                    <p className="text-sm font-medium">Certificate of Completion</p>
                    <p className="text-xs text-gray-500">Issue certificate upon completion</p>
                  </div>
                </div>
                <Switch checked={hasCertificate} onCheckedChange={setHasCertificate} />
              </div>

              <div className="flex items-center justify-between p-3 rounded-lg border">
                <div className="flex items-center gap-3">
                  <Download className="h-5 w-5 text-orange-600" />
                  <div>
                    <p className="text-sm font-medium">Downloadable Resources</p>
                    <p className="text-xs text-gray-500">Allow students to download materials</p>
                  </div>
                </div>
                <Switch checked={hasDownloadables} onCheckedChange={setHasDownloadables} />
              </div>
            </div>
          </Section>

          <div className="flex justify-between">
            <Button onClick={() => setActiveTab('content')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <Button onClick={() => setActiveTab('pricing')}>
              Next: Pricing <ArrowLeft className="h-4 w-4 ml-2 rotate-180" />
            </Button>
          </div>
        </TabsContent>

        {/* ── TAB 4: PRICING & ACCESS ──────────────────────────────────────── */}
        <TabsContent value="pricing" className="space-y-6">
          <Section title="Pricing" description="Set the course price and enrollment limits">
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
                  step={100}
                />
              </div>
              {errors.price && <p className="text-xs text-red-500 mt-1">{errors.price}</p>}
            </Field>

            <Field label="Enrollment Limit" hint="Maximum number of students (leave blank for unlimited)">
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

            <Field label="Access Duration (days)" hint="How many days students have access (leave blank for unlimited)">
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
          </Section>

          <Section title="Certification & Assessment" description="Link certificates and exams">
            <Field label="Certificate Template ID" hint="Optional: Link an existing certificate template">
              <Input
                placeholder="Certificate ID"
                value={certificateId}
                onChange={(e) => setCertificateId(e.target.value)}
              />
            </Field>

            <Field label="Final Exam ID" hint="Optional: Link an exam as the final assessment">
              <Input
                placeholder="Exam ID"
                value={finalExamId}
                onChange={(e) => setFinalExamId(e.target.value)}
              />
            </Field>
          </Section>

          {/* Summary Card */}
          <Card className="border-0 shadow-sm bg-gradient-to-r from-blue-50 to-indigo-50">
            <CardContent className="p-4 space-y-3">
              <p className="text-xs font-semibold text-blue-800 uppercase tracking-wide flex items-center gap-2">
                <FileText className="h-3 w-3" /> Course Summary
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-gray-600">Title</p>
                  <p className="font-medium text-gray-900 truncate">{title || '—'}</p>
                </div>
                <div>
                  <p className="text-gray-600">Level</p>
                  <p className="font-medium text-gray-900">{level || '—'}</p>
                </div>
                <div>
                  <p className="text-gray-600">Price</p>
                  <p className="font-medium text-gray-900">{price ? `₦${Number(price).toLocaleString()}` : 'Free'}</p>
                </div>
                <div>
                  <p className="text-gray-600">Certificate</p>
                  <Badge variant="outline" className="text-xs">{hasCertificate ? 'Yes' : 'No'}</Badge>
                </div>
              </div>
            </CardContent>
          </Card>

          <div className="flex justify-between">
            <Button onClick={() => setActiveTab('settings')} variant="outline">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back
            </Button>
            <div className="space-x-2">
              <Button
                variant="outline"
                onClick={() => handleSubmit()}
                disabled={saving}
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Save Changes'}
              </Button>
              <Button
                className="bg-blue-600 hover:bg-blue-700"
                onClick={() => handleSubmit()}
                disabled={saving}
              >
                {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
                Save & Publish
              </Button>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
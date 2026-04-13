'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import {
  lessonsService, Lesson, LessonType, VideoProvider,
  CompletionCriteria, CreateLessonDto, UpdateLessonDto,
} from '@/lib/services/lessons.service'
import { Input } from '@/components/system/input'
import { Button } from '@/components/system/button'
import { Card, CardContent } from '@/components/system/card'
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
  Clock, AlertCircle, Video, FileText, Link as LinkIcon,
  ClipboardList, Radio, Download, Lock, CheckCircle,
  ChevronRight,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ContentSelector } from '@/components/content/content-selector'
import { EditorContentDisplay } from '@/components/ui/editor-content-display'
import { contentService } from '@/lib/services/content.service'




// ── Helpers ────────────────────────────────────────────────────────────────

function formatDuration(minutes?: number) {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

const LESSON_TYPE_CONFIG: Record<LessonType, {
  label: string
  icon: React.ReactNode
  color: string
  bgColor: string
}> = {
  [LessonType.VIDEO]: {
    label: 'Video',
    icon: <Video className="h-4 w-4" />,
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
  },
  [LessonType.TEXT]: {
    label: 'Text',
    icon: <FileText className="h-4 w-4" />,
    color: 'text-green-600',
    bgColor: 'bg-green-50',
  },
  [LessonType.QUIZ]: {
    label: 'Quiz',
    icon: <ClipboardList className="h-4 w-4" />,
    color: 'text-orange-600',
    bgColor: 'bg-orange-50',
  },
  [LessonType.EXAM]: {
    label: 'Exam',
    icon: <FileText className="h-4 w-4" />,
    color: 'text-red-600',
    bgColor: 'bg-red-50',
  },
  [LessonType.ASSIGNMENT]: {
    label: 'Assignment',
    icon: <ClipboardList className="h-4 w-4" />,
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
  },
  [LessonType.LINK]: {
    label: 'Link',
    icon: <LinkIcon className="h-4 w-4" />,
    color: 'text-cyan-600',
    bgColor: 'bg-cyan-50',
  },
  [LessonType.LIVE_SESSION]: {
    label: 'Live Session',
    icon: <Radio className="h-4 w-4" />,
    color: 'text-pink-600',
    bgColor: 'bg-pink-50',
  },
}

function LessonTypeIcon({ type }: { type: LessonType }) {
  const config = LESSON_TYPE_CONFIG[type]
  return (
    <div className={`h-8 w-8 rounded-lg ${config.bgColor} flex items-center justify-center shrink-0 ${config.color}`}>
      {config.icon}
    </div>
  )
}

function LessonTypeBadge({ type }: { type: LessonType }) {
  const config = LESSON_TYPE_CONFIG[type]
  return (
    <Badge variant="outline" className={`text-xs ${config.bgColor} ${config.color} border-current/20`}>
      {config.label}
    </Badge>
  )
}

// ── Lesson Form ────────────────────────────────────────────────────────────

interface LessonFormProps {
  moduleId: string
  initial?: Partial<Lesson>
  onSave: (dto: CreateLessonDto | UpdateLessonDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}

function LessonForm({ moduleId, initial, onSave, onCancel, saving }: LessonFormProps) {
  const { org: activeOrg } = useAuth()
  const isEdit = !!initial?.id

  const [title, setTitle] = useState(initial?.title ?? '')
  const [type, setType] = useState<LessonType>(initial?.type ?? LessonType.VIDEO)
  const [description, setDescription] = useState(initial?.description ?? '')
  const [videoUrl, setVideoUrl] = useState(initial?.videoUrl ?? '')
  const [videoProvider, setVideoProvider] = useState<VideoProvider | ''>(initial?.videoProvider ?? '')
  const [videoDuration, setVideoDuration] = useState(initial?.videoDuration?.toString() ?? '')
  const [linkUrl, setLinkUrl] = useState(initial?.linkUrl ?? '')
  const [examId, setExamId] = useState(initial?.examId ?? '')
  const [duration, setDuration] = useState(initial?.duration?.toString() ?? '')
  const [isOptional, setIsOptional] = useState(initial?.isOptional ?? false)
  const [allowDownload, setAllowDownload] = useState(initial?.allowDownload ?? false)
  const [allowPreview, setAllowPreview] = useState(initial?.allowPreview ?? false)
  const [completionCriteria, setCompletionCriteria] = useState<CompletionCriteria | ''>(initial?.completionCriteria ?? '')
  const [minWatchPercentage, setMinWatchPercentage] = useState(initial?.minWatchPercentage?.toString() ?? '80')
  const [passingScore, setPassingScore] = useState(initial?.passingScore?.toString() ?? '')
  const [isPublished, setIsPublished] = useState(initial?.isPublished ?? false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [contentId, setContentId] = useState(initial?.contentId ?? '')
  const [selectedContent, setSelectedContent] = useState<any>(null)


  useEffect(() => {
    const fetchSelectedContent = async () => {
      if (contentId && activeOrg?.id) {
        try {
          const content = await contentService.getById(activeOrg.id, contentId)
          setSelectedContent(content)
        } catch (error) {
          console.error('Failed to fetch content:', error)
        }
      } else {
        setSelectedContent(null)
      }
    }
    fetchSelectedContent()
  }, [contentId, activeOrg?.id])

  // In the validate function, add validation for TEXT type
  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (title.trim().length < 3) e.title = 'At least 3 characters'

    // ✅ Add validation for TEXT lessons
    if (type === LessonType.TEXT && !contentId) {
      e.contentId = 'Content is required for text lessons'
    }

    if (type === LessonType.VIDEO && videoUrl && !videoUrl.startsWith('http'))
      e.videoUrl = 'Must be a valid URL'
    if (type === LessonType.LINK && linkUrl && !linkUrl.startsWith('http'))
      e.linkUrl = 'Must be a valid URL'
    if (duration && Number(duration) < 0) e.duration = 'Must be positive'
    if (passingScore && (Number(passingScore) < 0 || Number(passingScore) > 100))
      e.passingScore = 'Must be 0–100'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return

    const base: any = {
      title: title.trim(),
      moduleId,
      type,
      description: description.trim() || undefined,
      duration: duration ? Number(duration) : undefined,
      isOptional,
      allowDownload,
      allowPreview,
      completionCriteria: completionCriteria || undefined,
      passingScore: passingScore ? Number(passingScore) : undefined,
    }
    // ✅ Add contentId for TEXT lessons
    if (type === LessonType.TEXT) {
      base.contentId = contentId
    }

    if (type === LessonType.VIDEO) {
      base.videoUrl = videoUrl.trim() || undefined
      base.videoProvider = videoProvider || undefined
      base.videoDuration = videoDuration ? Number(videoDuration) : undefined
      base.minWatchPercentage = minWatchPercentage ? Number(minWatchPercentage) : undefined
    }

    if (type === LessonType.LINK) {
      base.linkUrl = linkUrl.trim() || undefined
    }

    if (type === LessonType.EXAM || type === LessonType.QUIZ) {
      base.examId = examId.trim() || undefined
    }

    if (isEdit) {
      base.isPublished = isPublished
    }

    await onSave(base)
  }

  // ── Which extra fields to show based on type ─────────────────────────

  const showVideoFields = type === LessonType.VIDEO
  const showLinkField = type === LessonType.LINK
  const showExamField = type === LessonType.EXAM || type === LessonType.QUIZ
  const showWatchPercentage = type === LessonType.VIDEO && completionCriteria === CompletionCriteria.VIDEO_COMPLETE
  const showPassingScore = type === LessonType.QUIZ || type === LessonType.EXAM

  return (
    <div className="space-y-5">

      {/* Title */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">
          Title <span className="text-red-500">*</span>
        </Label>
        <Input
          placeholder="e.g. Introduction to Variables"
          value={title}
          onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: '' })) }}
          className={errors.title ? 'border-red-400' : ''}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      {/* Type */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Lesson Type <span className="text-red-500">*</span></Label>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {Object.entries(LESSON_TYPE_CONFIG).map(([value, config]) => (
            <button
              key={value}
              type="button"
              onClick={() => setType(value as LessonType)}
              className={`p-2.5 rounded-xl border text-xs font-medium flex flex-col items-center gap-1.5 transition-all ${type === value
                ? `${config.bgColor} ${config.color} border-current ring-1 ring-current/30`
                : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                }`}
            >
              <span className={type === value ? config.color : 'text-gray-400'}>{config.icon}</span>
              {config.label}
            </button>
          ))}
        </div>
      </div>

      {/* Description */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description</Label>
        <Textarea
          placeholder="Briefly describe what this lesson covers..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={2}
          className="resize-none text-sm"
        />
      </div>

      {/* ✅ ADD THIS SECTION FOR TEXT LESSONS - Right after description */}
      {type === LessonType.TEXT && (
        <div className="space-y-3 p-4 rounded-xl bg-green-50/50 border border-green-100">
          <p className="text-sm font-semibold text-green-700">Content Selection</p>
          <p className="text-xs text-green-600 mb-2">
            Select or create rich text content for this lesson. Content can be reused across multiple lessons.
          </p>

          <ContentSelector
            value={contentId}
            onChange={async (id, content) => {
              setContentId(id)
              if (errors.contentId) {
                setErrors(prev => ({ ...prev, contentId: '' }))
              }
              // Optionally auto-fill title from content
              if (content && !title && !isEdit) {
                setTitle(content.title)
              }
            }}
            placeholder="Select or create content for this lesson"
          />

          {errors.contentId && (
            <p className="text-xs text-red-500">{errors.contentId}</p>
          )}

          {/* Preview selected content */}
          {selectedContent && selectedContent.body && (
            <div className="mt-3 p-3 bg-white rounded-lg border">
              <p className="text-xs font-medium text-gray-500 mb-2 flex items-center gap-1">
                <FileText className="h-3 w-3" />
                Content Preview:
              </p>
              <div className="max-h-32 overflow-y-auto">
                <EditorContentDisplay
                  content={selectedContent.body}
                  format="editorjs"
                  maxLength={200}
                  className="text-sm"
                  allowBasicFormatting={true}
                />
              </div>
              <div className="mt-2 pt-2 border-t text-xs text-gray-400">
                Status: {selectedContent.status === 'PUBLISHED' ? 'Published' : 'Draft'}
              </div>
            </div>
          )}
        </div>
      )}


      {/* ── Type-specific fields ─────────────────────────────────────── */}

      {/* VIDEO fields */}
      {showVideoFields && (
        <div className="space-y-3 p-3 rounded-xl bg-blue-50/50 border border-blue-100">
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">Video Settings</p>

          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Video URL</Label>
            <Input
              placeholder="https://youtube.com/watch?v=..."
              value={videoUrl}
              onChange={e => { setVideoUrl(e.target.value); if (errors.videoUrl) setErrors(p => ({ ...p, videoUrl: '' })) }}
              className={errors.videoUrl ? 'border-red-400' : ''}
            />
            {errors.videoUrl && <p className="text-xs text-red-500">{errors.videoUrl}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Provider</Label>
              <Select value={videoProvider} onValueChange={v => setVideoProvider(v as VideoProvider)}>
                <SelectTrigger className="bg-white">
                  <SelectValue placeholder="Select provider" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={VideoProvider.YOUTUBE}>YouTube</SelectItem>
                  <SelectItem value={VideoProvider.VIMEO}>Vimeo</SelectItem>
                  <SelectItem value={VideoProvider.WISTIA}>Wistia</SelectItem>
                  <SelectItem value={VideoProvider.CUSTOM}>Custom</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-sm font-medium">Video Duration (s)</Label>
              <Input
                placeholder="900"
                value={videoDuration}
                onChange={e => setVideoDuration(e.target.value)}
                type="number"
                min={0}
                className="bg-white"
              />
            </div>
          </div>
        </div>
      )}

      {/* LINK field */}
      {showLinkField && (
        <div className="space-y-1.5 p-3 rounded-xl bg-cyan-50/50 border border-cyan-100">
          <p className="text-xs font-semibold text-cyan-700 uppercase tracking-wide mb-2">Link Settings</p>
          <Label className="text-sm font-medium">External URL</Label>
          <Input
            placeholder="https://example.com/resource"
            value={linkUrl}
            onChange={e => { setLinkUrl(e.target.value); if (errors.linkUrl) setErrors(p => ({ ...p, linkUrl: '' })) }}
            className={errors.linkUrl ? 'border-red-400' : ''}
          />
          {errors.linkUrl && <p className="text-xs text-red-500">{errors.linkUrl}</p>}
        </div>
      )}

      {/* EXAM / QUIZ field */}
      {showExamField && (
        <div className="space-y-1.5 p-3 rounded-xl bg-red-50/50 border border-red-100">
          <p className="text-xs font-semibold text-red-700 uppercase tracking-wide mb-2">
            {type === LessonType.EXAM ? 'Exam' : 'Quiz'} Settings
          </p>
          <Label className="text-sm font-medium">
            {type === LessonType.EXAM ? 'Exam' : 'Quiz'} ID
          </Label>
          <Input
            placeholder="Paste the exam/quiz ID"
            value={examId}
            onChange={e => setExamId(e.target.value)}
          />
        </div>
      )}

      {/* Duration + Completion row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Duration (minutes)</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="e.g. 15"
              value={duration}
              onChange={e => { setDuration(e.target.value); if (errors.duration) setErrors(p => ({ ...p, duration: '' })) }}
              className={`pl-9 ${errors.duration ? 'border-red-400' : ''}`}
              type="number"
              min={0}
            />
          </div>
          {errors.duration && <p className="text-xs text-red-500">{errors.duration}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Completion Criteria</Label>
          <Select value={completionCriteria} onValueChange={v => setCompletionCriteria(v as CompletionCriteria)}>
            <SelectTrigger>
              <SelectValue placeholder="Select criteria" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={CompletionCriteria.VIDEO_COMPLETE}>Video Complete</SelectItem>
              <SelectItem value={CompletionCriteria.TIME_SPENT}>Time Spent</SelectItem>
              <SelectItem value={CompletionCriteria.MANUAL}>Manual</SelectItem>
              <SelectItem value={CompletionCriteria.QUIZ_PASS}>Quiz Pass</SelectItem>
              <SelectItem value={CompletionCriteria.EXAM_PASS}>Exam Pass</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Watch percentage — only when VIDEO_COMPLETE */}
        {showWatchPercentage && (
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Min Watch % (50–100)</Label>
            <Input
              placeholder="80"
              value={minWatchPercentage}
              onChange={e => setMinWatchPercentage(e.target.value)}
              type="number"
              min={50}
              max={100}
            />
          </div>
        )}

        {/* Passing score — quiz/exam */}
        {showPassingScore && (
          <div className="space-y-1.5">
            <Label className="text-sm font-medium">Passing Score (0–100)</Label>
            <Input
              placeholder="70"
              value={passingScore}
              onChange={e => { setPassingScore(e.target.value); if (errors.passingScore) setErrors(p => ({ ...p, passingScore: '' })) }}
              className={errors.passingScore ? 'border-red-400' : ''}
              type="number"
              min={0}
              max={100}
            />
            {errors.passingScore && <p className="text-xs text-red-500">{errors.passingScore}</p>}
          </div>
        )}

      </div>

      {/* Toggles */}
      <div className="space-y-2">
        {[
          {
            key: 'optional',
            icon: <CheckCircle className="h-4 w-4 text-gray-500" />,
            label: 'Optional lesson',
            sub: 'Can be skipped without affecting progress',
            value: isOptional,
            onChange: setIsOptional,
          },
          {
            key: 'download',
            icon: <Download className="h-4 w-4 text-gray-500" />,
            label: 'Allow download',
            sub: 'Students can download lesson content',
            value: allowDownload,
            onChange: setAllowDownload,
          },
          {
            key: 'preview',
            icon: <Eye className="h-4 w-4 text-gray-500" />,
            label: 'Allow preview',
            sub: 'Non-enrolled users can preview this lesson',
            value: allowPreview,
            onChange: setAllowPreview,
          },
          ...(isEdit ? [{
            key: 'published',
            icon: <Eye className="h-4 w-4 text-gray-500" />,
            label: 'Published',
            sub: 'Visible to enrolled students',
            value: isPublished,
            onChange: setIsPublished,
          }] : []),
        ].map(({ key, icon, label, sub, value, onChange }) => (
          <div key={key} className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
            <div className="flex items-center gap-3">
              {icon}
              <div>
                <p className="text-sm font-medium text-gray-800">{label}</p>
                <p className="text-xs text-gray-500">{sub}</p>
              </div>
            </div>
            <Switch checked={value} onCheckedChange={onChange} />
          </div>
        ))}
      </div>

      {/* Actions */}
      <div className="flex justify-end gap-2 pt-1">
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
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : isEdit ? 'Update Lesson' : 'Create Lesson'}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ModuleLessonsPage() {
  const { courseId, moduleId } = useParams<{ courseId: string; moduleId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse] = useState<Course | null>(null)
  const [module, setModule] = useState<CourseModule | null>(null)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  const [createOpen, setCreateOpen] = useState(false)
  const [editLesson, setEditLesson] = useState<Lesson | null>(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId || !moduleId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, moduleData, lessonsData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        modulesService.getOne(moduleId, activeOrg.id),
        lessonsService.getModuleLessons(moduleId, activeOrg.id),
      ])
      setCourse(courseData)
      setModule(moduleData)
      setLessons(Array.isArray(lessonsData) ? lessonsData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load lessons')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, moduleId, retryCount])



  // ── Handlers ───────────────────────────────────────────────────────────

  const handleCreate = async (dto: any) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await lessonsService.create(activeOrg.id, { ...dto, moduleId })
      toast({ title: 'Lesson created' })
      setCreateOpen(false)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to create lesson',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdate = async (dto: any) => {
    if (!activeOrg?.id || !editLesson) return
    setSaving(true)
    try {
      await lessonsService.update(editLesson.id, activeOrg.id, dto)
      toast({ title: 'Lesson updated' })
      setEditLesson(null)
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Failed to update lesson',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (lessonId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this lesson? This cannot be undone.')) return
    setDeletingId(lessonId)
    try {
      await lessonsService.remove(lessonId, activeOrg.id)
      toast({ title: 'Lesson deleted' })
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

  const handlePublishToggle = async (lesson: Lesson) => {
    if (!activeOrg?.id) return
    try {
      await lessonsService.update(lesson.id, activeOrg.id, { isPublished: !lesson.isPublished })
      toast({ title: lesson.isPublished ? 'Lesson unpublished' : 'Lesson published' })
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
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <Button
            onClick={() => setRetryCount(c => c + 1)}
            variant="outline"
            className="border-red-300 text-red-700"
          >
            <RefreshCw className="h-4 w-4 mr-2" /> Try Again
          </Button>
        </div>
      </div>
    )
  }

  const publishedCount = lessons.filter(l => l.isPublished).length

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-4xl mx-auto space-y-6">

      {/* Breadcrumb header */}
      <div className="space-y-1">
        <div className="flex items-center gap-1 text-xs text-gray-400 flex-wrap">
          <Link href="/dashboard/courses" className="hover:text-gray-600 transition-colors">Courses</Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}`} className="hover:text-gray-600 transition-colors truncate max-w-[120px]">
            {course?.title ?? '…'}
          </Link>
          <ChevronRight className="h-3 w-3" />
          <Link href={`/dashboard/courses/${courseId}/modules`} className="hover:text-gray-600 transition-colors">
            Modules
          </Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-gray-600 truncate max-w-[120px]">{module?.title ?? '…'}</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}/modules`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> Modules
            </Button>
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold text-gray-900 truncate">{module?.title}</h1>
            <p className="text-sm text-gray-500">
              {lessons.length} lesson{lessons.length !== 1 ? 's' : ''} · {publishedCount} published
            </p>
          </div>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1" /> Add Lesson
          </Button>
        </div>
      </div>

      {/* Module info strip */}
      {module && (
        <div className="flex items-center gap-4 p-3 bg-gray-50 rounded-xl border text-xs text-gray-500 flex-wrap">
          {module.type && (
            <span className="font-medium text-gray-700">
              {module.type.charAt(0) + module.type.slice(1).toLowerCase()} module
            </span>
          )}
          {module.duration && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {formatDuration(module.duration)}
            </span>
          )}
          {module.isOptional && <span className="text-amber-600">Optional</span>}
          {module.isPublished ? (
            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">Published</Badge>
          ) : (
            <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">Draft</Badge>
          )}
        </div>
      )}

      {/* Drag hint */}
      {lessons.length > 1 && (
        <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-700">
          <GripVertical className="h-4 w-4 shrink-0" />
          Drag lessons to reorder them within this module.
        </div>
      )}

      {/* Lesson list */}
      {lessons.length === 0 ? (
        <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
          <BookOpen className="h-12 w-12 text-gray-300 mx-auto mb-3" />
          <p className="font-semibold text-gray-600">No lessons yet</p>
          <p className="text-sm text-gray-400 mt-1 mb-5">
            Add your first lesson — video, text, quiz, exam, or an external link.
          </p>
          <Button
            size="sm"
            className="bg-blue-600 hover:bg-blue-700"
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="h-4 w-4 mr-1" /> Add First Lesson
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {lessons.map((lesson) => (
            <Card key={lesson.id} className="border shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-0">
                <div className="flex items-center gap-3 p-4">

                  {/* Drag + order */}
                  <div className="flex flex-col items-center gap-1 shrink-0">
                    <GripVertical className="h-4 w-4 text-gray-300 cursor-grab" />
                    <span className="text-xs font-bold text-gray-400">{lesson.order}</span>
                  </div>

                  {/* Type icon */}
                  <LessonTypeIcon type={lesson.type} />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-0.5">
                      <p className="font-medium text-gray-900 text-sm truncate">{lesson.title}</p>
                      <LessonTypeBadge type={lesson.type} />
                      {lesson.isPublished ? (
                        <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">Published</Badge>
                      ) : (
                        <Badge variant="outline" className="text-xs bg-yellow-50 text-yellow-700 border-yellow-200">Draft</Badge>
                      )}
                      {lesson.isOptional && (
                        <Badge variant="outline" className="text-xs bg-gray-100 text-gray-500">Optional</Badge>
                      )}
                      {lesson.allowPreview && (
                        <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">Preview</Badge>
                      )}
                    </div>

                    {lesson.description && (
                      <p className="text-xs text-gray-500 truncate">{lesson.description}</p>
                    )}

                    {/* Meta */}
                    <div className="flex items-center gap-3 mt-1 text-xs text-gray-400 flex-wrap">
                      {lesson.duration && (
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />{formatDuration(lesson.duration)}
                        </span>
                      )}
                      {lesson.allowDownload && (
                        <span className="flex items-center gap-1 text-green-600">
                          <Download className="h-3 w-3" /> Downloadable
                        </span>
                      )}
                      {lesson.completionCriteria && (
                        <span className="text-gray-400">
                          {lesson.completionCriteria.replace(/_/g, ' ').toLowerCase()}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Progress indicator */}
                  {lesson.progress && (
                    <div className="hidden sm:flex flex-col items-end gap-1 shrink-0">
                      {lesson.progress.completed ? (
                        <span className="text-xs text-green-600 flex items-center gap-1 font-medium">
                          <CheckCircle className="h-3.5 w-3.5" /> Done
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">{lesson.progress.percentage ?? 0}%</span>
                      )}
                    </div>
                  )}

                  {/* Actions */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0">
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-44">
                      <DropdownMenuItem
                        onClick={() => setEditLesson(lesson)}
                        className="cursor-pointer"
                      >
                        <Edit className="h-4 w-4 mr-2" /> Edit Lesson
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => handlePublishToggle(lesson)}
                        className="cursor-pointer"
                      >
                        {lesson.isPublished
                          ? <><EyeOff className="h-4 w-4 mr-2" /> Unpublish</>
                          : <><Eye className="h-4 w-4 mr-2" /> Publish</>}
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={() => handleDelete(lesson.id)}
                        className="text-red-600 focus:text-red-700 focus:bg-red-50 cursor-pointer"
                        disabled={deletingId === lesson.id}
                      >
                        {deletingId === lesson.id
                          ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                          : <Trash className="h-4 w-4 mr-2" />}
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* ── Create Dialog ─────────────────────────────────────────────── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Lesson</DialogTitle>
            <DialogDescription>
              Add a new lesson to <span className="font-medium">{module?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <LessonForm
            moduleId={moduleId}
            onSave={handleCreate}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ───────────────────────────────────────────────── */}
      <Dialog open={!!editLesson} onOpenChange={open => { if (!open) setEditLesson(null) }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Lesson</DialogTitle>
            <DialogDescription>Update the lesson details below.</DialogDescription>
          </DialogHeader>
          {editLesson && (
            <LessonForm
              moduleId={moduleId}
              initial={editLesson}
              onSave={handleUpdate}
              onCancel={() => setEditLesson(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
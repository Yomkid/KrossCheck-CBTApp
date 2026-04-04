'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import {
  quizzesService, Quiz, QuizQuestion, QuizAttempt, QuizStatus,
  QuestionType, CreateQuizDto, UpdateQuizDto, AddQuestionDto,
} from '@/lib/services/quizzes.service'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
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
} from '@/components/ui/dialog'
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table'
import {
  ArrowLeft, Plus, Trash, Edit, RefreshCw, FileText,
  MoreVertical, Loader2, AlertCircle, ChevronRight, Clock,
  Users, CheckCircle, XCircle, Award, Eye, BarChart2,
  GripVertical, HelpCircle,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

// ── Helpers ────────────────────────────────────────────────────────────────

function getStatusBadge(status: QuizStatus) {
  const map: Record<QuizStatus, { label: string; className: string }> = {
    [QuizStatus.DRAFT]:     { label: 'Draft',     className: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
    [QuizStatus.PUBLISHED]: { label: 'Published', className: 'bg-green-50 text-green-700 border-green-200' },
    [QuizStatus.ARCHIVED]:  { label: 'Archived',  className: 'bg-gray-50 text-gray-600 border-gray-200' },
  }
  const s = map[status] ?? { label: status, className: '' }
  return <Badge variant="outline" className={`text-xs ${s.className}`}>{s.label}</Badge>
}

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  [QuestionType.MULTIPLE_CHOICE]: 'Multiple Choice',
  [QuestionType.TRUE_FALSE]:      'True / False',
  [QuestionType.SHORT_ANSWER]:    'Short Answer',
  [QuestionType.ESSAY]:           'Essay',
  [QuestionType.MATCHING]:        'Matching',
  [QuestionType.FILL_IN_BLANK]:   'Fill in the Blank',
}

function formatTime(seconds?: number) {
  if (!seconds) return '—'
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return m > 0 ? `${m}m ${s}s` : `${s}s`
}

// ── Quiz Form ──────────────────────────────────────────────────────────────

function QuizForm({
  moduleId,
  initial,
  onSave,
  onCancel,
  saving,
}: {
  moduleId: string
  initial?: Partial<Quiz>
  onSave: (dto: CreateQuizDto | UpdateQuizDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [title, setTitle]               = useState(initial?.title ?? '')
  const [description, setDescription]   = useState(initial?.description ?? '')
  const [passingScore, setPassingScore] = useState(initial?.passingScore?.toString() ?? '70')
  const [timeLimit, setTimeLimit]       = useState(initial?.timeLimit?.toString() ?? '')
  const [maxAttempts, setMaxAttempts]   = useState(initial?.maxAttempts?.toString() ?? '')
  const [showAnswers, setShowAnswers]   = useState(initial?.showAnswers ?? true)
  const [shuffle, setShuffle]           = useState(initial?.shuffleQuestions ?? false)
  const [status, setStatus]             = useState<QuizStatus>(initial?.status ?? QuizStatus.DRAFT)
  const [errors, setErrors]             = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!title.trim()) e.title = 'Title is required'
    if (passingScore && (Number(passingScore) < 0 || Number(passingScore) > 100))
      e.passingScore = 'Must be 0–100'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    await onSave({
      title: title.trim(),
      moduleId,
      description: description.trim() || undefined,
      passingScore: passingScore ? Number(passingScore) : undefined,
      timeLimit: timeLimit ? Number(timeLimit) : undefined,
      maxAttempts: maxAttempts ? Number(maxAttempts) : undefined,
      showAnswers,
      shuffleQuestions: shuffle,
      status,
    })
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Title <span className="text-red-500">*</span></Label>
        <Input
          placeholder="e.g. Module 1 Knowledge Check"
          value={title}
          onChange={e => { setTitle(e.target.value); if (errors.title) setErrors(p => ({ ...p, title: '' })) }}
          className={errors.title ? 'border-red-400' : ''}
        />
        {errors.title && <p className="text-xs text-red-500">{errors.title}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Description</Label>
        <Textarea
          placeholder="Instructions for students..."
          value={description}
          onChange={e => setDescription(e.target.value)}
          rows={3}
          className="resize-none text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Passing Score (%)</Label>
          <Input
            placeholder="70"
            value={passingScore}
            onChange={e => { setPassingScore(e.target.value); if (errors.passingScore) setErrors(p => ({ ...p, passingScore: '' })) }}
            className={errors.passingScore ? 'border-red-400' : ''}
            type="number" min={0} max={100}
          />
          {errors.passingScore && <p className="text-xs text-red-500">{errors.passingScore}</p>}
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Time Limit (min)</Label>
          <div className="relative">
            <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="No limit"
              value={timeLimit}
              onChange={e => setTimeLimit(e.target.value)}
              className="pl-9"
              type="number" min={1}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Max Attempts</Label>
          <Input
            placeholder="Unlimited"
            value={maxAttempts}
            onChange={e => setMaxAttempts(e.target.value)}
            type="number" min={1}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Status</Label>
        <Select value={status} onValueChange={v => setStatus(v as QuizStatus)}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={QuizStatus.DRAFT}>Draft</SelectItem>
            <SelectItem value={QuizStatus.PUBLISHED}>Published</SelectItem>
            <SelectItem value={QuizStatus.ARCHIVED}>Archived</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
          <div>
            <p className="text-sm font-medium text-gray-800">Show answers after submission</p>
            <p className="text-xs text-gray-500">Students see correct answers when quiz is done</p>
          </div>
          <Switch checked={showAnswers} onCheckedChange={setShowAnswers} />
        </div>
        <div className="flex items-center justify-between p-3 rounded-lg border bg-gray-50/50">
          <div>
            <p className="text-sm font-medium text-gray-800">Shuffle questions</p>
            <p className="text-xs text-gray-500">Randomise question order for each attempt</p>
          </div>
          <Switch checked={shuffle} onCheckedChange={setShuffle} />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={saving}>
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : initial?.id ? 'Update Quiz' : 'Create Quiz'}
        </Button>
      </div>
    </div>
  )
}

// ── Question Form ──────────────────────────────────────────────────────────

function QuestionForm({
  initial,
  onSave,
  onCancel,
  saving,
}: {
  initial?: Partial<QuizQuestion>
  onSave: (dto: AddQuestionDto) => Promise<void>
  onCancel: () => void
  saving: boolean
}) {
  const [question, setQuestion]         = useState(initial?.question ?? '')
  const [type, setType]                 = useState<QuestionType>(initial?.type ?? QuestionType.MULTIPLE_CHOICE)
  const [points, setPoints]             = useState(initial?.points?.toString() ?? '1')
  const [explanation, setExplanation]   = useState(initial?.explanation ?? '')
  const [correctAnswer, setCorrectAnswer] = useState<any>(initial?.correctAnswer ?? '')
  const [options, setOptions]           = useState<string[]>(
    Array.isArray(initial?.options) ? initial.options.map(String) : ['', '', '', '']
  )
  const [errors, setErrors]             = useState<Record<string, string>>({})

  const validate = () => {
    const e: Record<string, string> = {}
    if (!question.trim()) e.question = 'Question is required'
    if (!correctAnswer && correctAnswer !== false) e.correctAnswer = 'Correct answer is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = async () => {
    if (!validate()) return
    const filteredOptions = options.filter(o => o.trim())
    await onSave({
      question: question.trim(),
      type,
      points: points ? Number(points) : 1,
      explanation: explanation.trim() || undefined,
      correctAnswer,
      options: (type === QuestionType.MULTIPLE_CHOICE || type === QuestionType.MATCHING)
        ? filteredOptions
        : undefined,
    })
  }

  const updateOption = (index: number, value: string) => {
    const next = [...options]
    next[index] = value
    setOptions(next)
  }

  const showOptions = type === QuestionType.MULTIPLE_CHOICE || type === QuestionType.MATCHING
  const showTrueFalse = type === QuestionType.TRUE_FALSE

  return (
    <div className="space-y-4">

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Question <span className="text-red-500">*</span></Label>
        <Textarea
          placeholder="Enter your question..."
          value={question}
          onChange={e => { setQuestion(e.target.value); if (errors.question) setErrors(p => ({ ...p, question: '' })) }}
          className={`resize-none text-sm ${errors.question ? 'border-red-400' : ''}`}
          rows={3}
        />
        {errors.question && <p className="text-xs text-red-500">{errors.question}</p>}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Question Type</Label>
          <Select value={type} onValueChange={v => setType(v as QuestionType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.entries(QUESTION_TYPE_LABELS).map(([value, label]) => (
                <SelectItem key={value} value={value}>{label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-sm font-medium">Points</Label>
          <Input
            placeholder="1"
            value={points}
            onChange={e => setPoints(e.target.value)}
            type="number" min={0}
          />
        </div>
      </div>

      {/* Options for multiple choice */}
      {showOptions && (
        <div className="space-y-2">
          <Label className="text-sm font-medium">Answer Options</Label>
          {options.map((opt, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-xs text-gray-400 w-4 shrink-0">{String.fromCharCode(65 + i)}.</span>
              <Input
                placeholder={`Option ${String.fromCharCode(65 + i)}`}
                value={opt}
                onChange={e => updateOption(i, e.target.value)}
                className="text-sm"
              />
            </div>
          ))}
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setOptions(p => [...p, ''])}
            className="text-xs"
          >
            <Plus className="h-3 w-3 mr-1" /> Add Option
          </Button>
        </div>
      )}

      {/* Correct answer */}
      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Correct Answer <span className="text-red-500">*</span></Label>

        {showTrueFalse ? (
          <Select
            value={String(correctAnswer)}
            onValueChange={v => { setCorrectAnswer(v === 'true'); if (errors.correctAnswer) setErrors(p => ({ ...p, correctAnswer: '' })) }}
          >
            <SelectTrigger className={errors.correctAnswer ? 'border-red-400' : ''}>
              <SelectValue placeholder="Select correct answer" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="true">True</SelectItem>
              <SelectItem value="false">False</SelectItem>
            </SelectContent>
          </Select>
        ) : showOptions ? (
          <Select
            value={String(correctAnswer)}
            onValueChange={v => { setCorrectAnswer(v); if (errors.correctAnswer) setErrors(p => ({ ...p, correctAnswer: '' })) }}
          >
            <SelectTrigger className={errors.correctAnswer ? 'border-red-400' : ''}>
              <SelectValue placeholder="Select correct option" />
            </SelectTrigger>
            <SelectContent>
              {options.filter(o => o.trim()).map((opt, i) => (
                <SelectItem key={i} value={opt}>{opt}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input
            placeholder="Enter the correct answer..."
            value={String(correctAnswer)}
            onChange={e => { setCorrectAnswer(e.target.value); if (errors.correctAnswer) setErrors(p => ({ ...p, correctAnswer: '' })) }}
            className={errors.correctAnswer ? 'border-red-400' : ''}
          />
        )}
        {errors.correctAnswer && <p className="text-xs text-red-500">{errors.correctAnswer}</p>}
      </div>

      <div className="space-y-1.5">
        <Label className="text-sm font-medium">Explanation (optional)</Label>
        <Textarea
          placeholder="Explain why this is the correct answer..."
          value={explanation}
          onChange={e => setExplanation(e.target.value)}
          rows={2}
          className="resize-none text-sm"
        />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <Button variant="outline" size="sm" onClick={onCancel} disabled={saving}>Cancel</Button>
        <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={handleSubmit} disabled={saving}>
          {saving
            ? <><Loader2 className="h-3.5 w-3.5 mr-1.5 animate-spin" /> Saving…</>
            : initial?.id ? 'Update Question' : 'Add Question'}
        </Button>
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function ModuleQuizzesPage() {
  const { courseId, moduleId } = useParams<{ courseId: string; moduleId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse]     = useState<Course | null>(null)
  const [module, setModule]     = useState<CourseModule | null>(null)
  const [quizzes, setQuizzes]   = useState<Quiz[]>([])
  const [loading, setLoading]   = useState(true)
  const [error, setError]       = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)

  // Selected quiz for question management
  const [selectedQuiz, setSelectedQuiz]     = useState<Quiz | null>(null)
  const [questions, setQuestions]           = useState<QuizQuestion[]>([])
  const [attempts, setAttempts]             = useState<QuizAttempt[]>([])
  const [questionsLoading, setQuestionsLoading] = useState(false)
  const [attemptsLoading, setAttemptsLoading]   = useState(false)

  // Dialogs
  const [createOpen, setCreateOpen]         = useState(false)
  const [editQuiz, setEditQuiz]             = useState<Quiz | null>(null)
  const [addQuestionOpen, setAddQuestionOpen] = useState(false)
  const [editQuestion, setEditQuestion]     = useState<QuizQuestion | null>(null)
  const [saving, setSaving]                 = useState(false)
  const [deletingId, setDeletingId]         = useState<string | null>(null)

  // ── Fetch ──────────────────────────────────────────────────────────────

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId || !moduleId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, moduleData, quizData] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        modulesService.getOne(moduleId, activeOrg.id),
        quizzesService.getModuleQuizzes(moduleId, activeOrg.id),
      ])
      setCourse(courseData)
      setModule(moduleData)
      setQuizzes(Array.isArray(quizData) ? quizData : [])
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load quizzes')
    } finally {
      setLoading(false)
    }
  }

  const fetchQuestions = async (quizId: string) => {
    if (!activeOrg?.id) return
    setQuestionsLoading(true)
    try {
      const data = await quizzesService.getQuestions(quizId, activeOrg.id)
      setQuestions(Array.isArray(data) ? data : [])
    } catch (err: any) {
      toast({ title: 'Failed to load questions', description: err.message, variant: 'destructive' })
    } finally {
      setQuestionsLoading(false)
    }
  }

  const fetchAttempts = async (quizId: string) => {
    if (!activeOrg?.id) return
    setAttemptsLoading(true)
    try {
      const data = await quizzesService.getAttempts(quizId, activeOrg.id)
      setAttempts(Array.isArray(data) ? data : [])
    } catch (err: any) {
      console.error('Failed to load attempts:', err)
    } finally {
      setAttemptsLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, moduleId, retryCount])

  useEffect(() => {
    if (selectedQuiz) {
      fetchQuestions(selectedQuiz.id)
      fetchAttempts(selectedQuiz.id)
    }
  }, [selectedQuiz])

  // ── Quiz Handlers ──────────────────────────────────────────────────────

  const handleCreateQuiz = async (dto: any) => {
    if (!activeOrg?.id) return
    setSaving(true)
    try {
      await quizzesService.create(activeOrg.id, { ...dto, moduleId })
      toast({ title: 'Quiz created' })
      setCreateOpen(false)
      fetchData()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateQuiz = async (dto: any) => {
    if (!activeOrg?.id || !editQuiz) return
    setSaving(true)
    try {
      await quizzesService.update(editQuiz.id, activeOrg.id, dto)
      toast({ title: 'Quiz updated' })
      setEditQuiz(null)
      fetchData()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteQuiz = async (quizId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this quiz and all its questions and attempts?')) return
    setDeletingId(quizId)
    try {
      await quizzesService.remove(quizId, activeOrg.id)
      toast({ title: 'Quiz deleted' })
      if (selectedQuiz?.id === quizId) setSelectedQuiz(null)
      fetchData()
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setDeletingId(null)
    }
  }

  // ── Question Handlers ─────────────────────────────────────────────────

  const handleAddQuestion = async (dto: AddQuestionDto) => {
    if (!activeOrg?.id || !selectedQuiz) return
    setSaving(true)
    try {
      await quizzesService.addQuestion(selectedQuiz.id, activeOrg.id, dto)
      toast({ title: 'Question added' })
      setAddQuestionOpen(false)
      fetchQuestions(selectedQuiz.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleUpdateQuestion = async (dto: AddQuestionDto) => {
    if (!activeOrg?.id || !editQuestion) return
    setSaving(true)
    try {
      await quizzesService.updateQuestion(editQuestion.id, activeOrg.id, dto)
      toast({ title: 'Question updated' })
      setEditQuestion(null)
      if (selectedQuiz) fetchQuestions(selectedQuiz.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteQuestion = async (questionId: string) => {
    if (!activeOrg?.id) return
    if (!confirm('Delete this question?')) return
    setDeletingId(questionId)
    try {
      await quizzesService.deleteQuestion(questionId, activeOrg.id)
      toast({ title: 'Question deleted' })
      if (selectedQuiz) fetchQuestions(selectedQuiz.id)
    } catch (err: any) {
      toast({ title: 'Failed', description: err.response?.data?.message || err.message, variant: 'destructive' })
    } finally {
      setDeletingId(null)
    }
  }

  // ── Loading / Error ────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-6xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-48 rounded-xl" />
          <Skeleton className="h-48 col-span-2 rounded-xl" />
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 max-w-6xl mx-auto">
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
    <div className="p-3 sm:p-4 md:p-6 max-w-6xl mx-auto space-y-6">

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
          <span className="text-gray-600">Quizzes</span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <Link href={`/dashboard/courses/${courseId}/modules/${moduleId}/lessons`}>
            <Button variant="ghost" size="sm" className="gap-2">
              <ArrowLeft className="h-4 w-4" /> {module?.title ?? 'Module'}
            </Button>
          </Link>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-gray-900">Quizzes</h1>
            <p className="text-sm text-gray-500">{quizzes.length} quiz{quizzes.length !== 1 ? 'zes' : ''}</p>
          </div>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 w-full sm:w-auto" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Quiz
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Quiz List ───────────────────────────────────────────────── */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Quizzes</p>

          {quizzes.length === 0 ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-8 text-center">
              <FileText className="h-10 w-10 text-gray-300 mx-auto mb-2" />
              <p className="font-medium text-sm text-gray-600">No quizzes yet</p>
              <Button size="sm" className="mt-3 bg-blue-600 hover:bg-blue-700" onClick={() => setCreateOpen(true)}>
                <Plus className="h-3.5 w-3.5 mr-1" /> Create Quiz
              </Button>
            </div>
          ) : (
            quizzes.map(quiz => (
              <Card
                key={quiz.id}
                className={`border cursor-pointer transition-all hover:shadow-md ${
                  selectedQuiz?.id === quiz.id ? 'ring-2 ring-blue-500 shadow-md' : 'shadow-sm'
                }`}
                onClick={() => setSelectedQuiz(quiz)}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <p className="font-semibold text-sm text-gray-900 leading-snug">{quiz.title}</p>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 w-7 p-0 shrink-0"
                          onClick={e => e.stopPropagation()}
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="w-40">
                        <DropdownMenuItem onClick={e => { e.stopPropagation(); setEditQuiz(quiz) }}>
                          <Edit className="h-4 w-4 mr-2" /> Edit Quiz
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={e => { e.stopPropagation(); handleDeleteQuiz(quiz.id) }}
                          className="text-red-600 focus:text-red-700 focus:bg-red-50"
                          disabled={deletingId === quiz.id}
                        >
                          {deletingId === quiz.id
                            ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                            : <Trash className="h-4 w-4 mr-2" />}
                          Delete
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap mb-2">
                    {getStatusBadge(quiz.status)}
                    <span className="text-xs text-gray-500">
                      {quiz.questionCount ?? 0} questions · {quiz.totalPoints ?? 0} pts
                    </span>
                  </div>

                  <div className="flex items-center gap-3 text-xs text-gray-400">
                    <span>Pass: {quiz.passingScore}%</span>
                    {quiz.timeLimit && (
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />{quiz.timeLimit}m
                      </span>
                    )}
                    {quiz.maxAttempts && <span>Max {quiz.maxAttempts} attempts</span>}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* ── Quiz Detail ─────────────────────────────────────────────── */}
        <div className="lg:col-span-2">
          {!selectedQuiz ? (
            <div className="border-2 border-dashed border-gray-200 rounded-xl p-12 text-center">
              <HelpCircle className="h-12 w-12 text-gray-300 mx-auto mb-3" />
              <p className="font-medium text-gray-600">Select a quiz</p>
              <p className="text-sm text-gray-400 mt-1">Click a quiz on the left to manage its questions and view attempts</p>
            </div>
          ) : (
            <Tabs defaultValue="questions">
              <div className="flex items-center justify-between mb-3 flex-wrap gap-2">
                <TabsList className="bg-gray-100">
                  <TabsTrigger value="questions" className="text-sm">
                    Questions <Badge className="ml-1.5 text-xs h-5">{questions.length}</Badge>
                  </TabsTrigger>
                  <TabsTrigger value="attempts" className="text-sm">
                    Attempts <Badge className="ml-1.5 text-xs h-5">{attempts.length}</Badge>
                  </TabsTrigger>
                </TabsList>
                <Button
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700"
                  onClick={() => setAddQuestionOpen(true)}
                >
                  <Plus className="h-4 w-4 mr-1" /> Add Question
                </Button>
              </div>

              {/* ── Questions Tab ──────────────────────────────────── */}
              <TabsContent value="questions">
                {questionsLoading ? (
                  <div className="space-y-3">
                    {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
                  </div>
                ) : questions.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
                    <HelpCircle className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p className="font-medium text-gray-600 text-sm">No questions yet</p>
                    <p className="text-xs text-gray-400 mt-1 mb-4">Add questions to this quiz</p>
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-700" onClick={() => setAddQuestionOpen(true)}>
                      <Plus className="h-3.5 w-3.5 mr-1" /> Add First Question
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {questions.map((q, index) => (
                      <Card key={q.id} className="border shadow-sm group">
                        <CardContent className="p-4">
                          <div className="flex items-start gap-3">
                            <div className="flex flex-col items-center gap-1 shrink-0 pt-1">
                              <GripVertical className="h-4 w-4 text-gray-300" />
                              <span className="text-xs font-bold text-gray-400">{index + 1}</span>
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 mb-1">{q.question}</p>
                              <div className="flex items-center gap-2 flex-wrap">
                                <Badge variant="outline" className="text-xs bg-blue-50 text-blue-700 border-blue-200">
                                  {QUESTION_TYPE_LABELS[q.type]}
                                </Badge>
                                <span className="text-xs text-gray-500">{q.points} pt{q.points !== 1 ? 's' : ''}</span>
                                {q.explanation && (
                                  <span className="text-xs text-green-600">Has explanation</span>
                                )}
                              </div>

                              {/* Show options for MC */}
                              {q.type === QuestionType.MULTIPLE_CHOICE && Array.isArray(q.options) && (
                                <div className="mt-2 space-y-1">
                                  {q.options.map((opt: any, i: number) => (
                                    <div
                                      key={i}
                                      className={`text-xs flex items-center gap-1.5 ${
                                        String(opt) === String(q.correctAnswer)
                                          ? 'text-green-700 font-medium'
                                          : 'text-gray-500'
                                      }`}
                                    >
                                      {String(opt) === String(q.correctAnswer)
                                        ? <CheckCircle className="h-3 w-3 text-green-600 shrink-0" />
                                        : <span className="h-3 w-3 rounded-full border border-gray-300 shrink-0" />}
                                      {String(opt)}
                                    </div>
                                  ))}
                                </div>
                              )}

                              {/* True/False */}
                              {q.type === QuestionType.TRUE_FALSE && (
                                <p className="text-xs text-green-700 mt-1 font-medium">
                                  Correct: {String(q.correctAnswer)}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0"
                                onClick={() => setEditQuestion(q)}
                              >
                                <Edit className="h-3.5 w-3.5" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="h-7 w-7 p-0 text-red-500 hover:text-red-600 hover:bg-red-50"
                                onClick={() => handleDeleteQuestion(q.id)}
                                disabled={deletingId === q.id}
                              >
                                {deletingId === q.id
                                  ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  : <Trash className="h-3.5 w-3.5" />}
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}

                    <div className="pt-2 border-t flex items-center justify-between text-sm text-gray-500">
                      <span>{questions.length} questions</span>
                      <span>{questions.reduce((s, q) => s + q.points, 0)} total points</span>
                    </div>
                  </div>
                )}
              </TabsContent>

              {/* ── Attempts Tab ───────────────────────────────────── */}
              <TabsContent value="attempts">
                {attemptsLoading ? (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-14 rounded-lg" />)}
                  </div>
                ) : attempts.length === 0 ? (
                  <div className="border-2 border-dashed border-gray-200 rounded-xl p-10 text-center">
                    <Users className="h-10 w-10 text-gray-300 mx-auto mb-2" />
                    <p className="font-medium text-gray-600 text-sm">No attempts yet</p>
                    <p className="text-xs text-gray-400 mt-1">Students haven't taken this quiz yet</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader className="bg-gray-50">
                        <TableRow>
                          <TableHead className="font-semibold">Student</TableHead>
                          <TableHead className="font-semibold">Score</TableHead>
                          <TableHead className="font-semibold">Result</TableHead>
                          <TableHead className="font-semibold">Time Spent</TableHead>
                          <TableHead className="font-semibold">Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {attempts.map(attempt => (
                          <TableRow key={attempt.id} className="hover:bg-gray-50">
                            <TableCell>
                              <div>
                                <p className="text-sm font-medium text-gray-900">
                                  {attempt.user?.firstName
                                    ? `${attempt.user.firstName} ${attempt.user.lastName ?? ''}`
                                    : attempt.user?.email}
                                </p>
                                <p className="text-xs text-gray-500">{attempt.user?.email}</p>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div>
                                <span className="text-sm font-semibold text-gray-900">
                                  {attempt.score ?? '—'}
                                </span>
                                {attempt.percentage !== undefined && (
                                  <span className="text-xs text-gray-500 ml-1">
                                    ({Math.round(attempt.percentage)}%)
                                  </span>
                                )}
                              </div>
                            </TableCell>
                            <TableCell>
                              {attempt.passed !== undefined ? (
                                attempt.passed ? (
                                  <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200">
                                    <CheckCircle className="h-3 w-3 mr-1" /> Passed
                                  </Badge>
                                ) : (
                                  <Badge variant="outline" className="text-xs bg-red-50 text-red-700 border-red-200">
                                    <XCircle className="h-3 w-3 mr-1" /> Failed
                                  </Badge>
                                )
                              ) : (
                                <span className="text-xs text-gray-400">—</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">{formatTime(attempt.timeSpent)}</span>
                            </TableCell>
                            <TableCell>
                              <span className="text-sm text-gray-600">
                                {attempt.submittedAt
                                  ? new Date(attempt.submittedAt).toLocaleDateString()
                                  : 'In progress'}
                              </span>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>

                    {/* Summary row */}
                    <div className="px-4 py-3 bg-gray-50 border-t flex items-center gap-6 text-xs text-gray-500 flex-wrap">
                      <span>{attempts.length} total attempts</span>
                      <span>
                        Pass rate:{' '}
                        <span className="font-semibold text-gray-700">
                          {attempts.length > 0
                            ? `${Math.round((attempts.filter(a => a.passed).length / attempts.length) * 100)}%`
                            : '—'}
                        </span>
                      </span>
                      <span>
                        Avg score:{' '}
                        <span className="font-semibold text-gray-700">
                          {attempts.length > 0 && attempts.some(a => a.percentage !== undefined)
                            ? `${Math.round(attempts.reduce((s, a) => s + (a.percentage ?? 0), 0) / attempts.length)}%`
                            : '—'}
                        </span>
                      </span>
                    </div>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          )}
        </div>
      </div>

      {/* ── Create Quiz Dialog ─────────────────────────────────────────── */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Quiz</DialogTitle>
            <DialogDescription>
              Add a new quiz to <span className="font-medium">{module?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <QuizForm
            moduleId={moduleId}
            onSave={handleCreateQuiz}
            onCancel={() => setCreateOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Quiz Dialog ───────────────────────────────────────────── */}
      <Dialog open={!!editQuiz} onOpenChange={open => { if (!open) setEditQuiz(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Quiz</DialogTitle>
            <DialogDescription>Update quiz settings.</DialogDescription>
          </DialogHeader>
          {editQuiz && (
            <QuizForm
              moduleId={moduleId}
              initial={editQuiz}
              onSave={handleUpdateQuiz}
              onCancel={() => setEditQuiz(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* ── Add Question Dialog ────────────────────────────────────────── */}
      <Dialog open={addQuestionOpen} onOpenChange={setAddQuestionOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Question</DialogTitle>
            <DialogDescription>
              Add a new question to <span className="font-medium">{selectedQuiz?.title}</span>
            </DialogDescription>
          </DialogHeader>
          <QuestionForm
            onSave={handleAddQuestion}
            onCancel={() => setAddQuestionOpen(false)}
            saving={saving}
          />
        </DialogContent>
      </Dialog>

      {/* ── Edit Question Dialog ───────────────────────────────────────── */}
      <Dialog open={!!editQuestion} onOpenChange={open => { if (!open) setEditQuestion(null) }}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Question</DialogTitle>
            <DialogDescription>Update the question details.</DialogDescription>
          </DialogHeader>
          {editQuestion && (
            <QuestionForm
              initial={editQuestion}
              onSave={handleUpdateQuestion}
              onCancel={() => setEditQuestion(null)}
              saving={saving}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
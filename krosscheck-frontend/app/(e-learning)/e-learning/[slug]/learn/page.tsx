'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { lessonsService, Lesson, LessonType, VideoProvider } from '@/lib/services/lessons.service'
import { enrollmentsService, Enrollment } from '@/lib/services/enrollments.service'
import { quizzesService, Quiz } from '@/lib/services/quizzes.service'
import { assignmentsService, Assignment } from '@/lib/services/assignments.service'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import {
    ChevronLeft, ChevronRight, CheckCircle, Circle, Lock,
    Menu, X, BookOpen, Video, FileText, ClipboardList,
    Link as LinkIcon, Radio, Play, ExternalLink, ChevronDown,
    ChevronUp, ArrowLeft, Award, Clock, AlertCircle,
    RotateCcw, ThumbsUp, Loader2,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Types ──────────────────────────────────────────────────────────────────

interface ModuleWithLessons extends CourseModule {
    lessons: Lesson[]
}

interface LessonProgress {
    [lessonId: string]: boolean
}

// ── Helpers ────────────────────────────────────────────────────────────────

function getLessonIcon(type: LessonType, size = 'h-4 w-4') {
    const icons: Record<LessonType, React.ReactNode> = {
        [LessonType.VIDEO]: <Video className={size} />,
        [LessonType.TEXT]: <FileText className={size} />,
        [LessonType.QUIZ]: <ClipboardList className={size} />,
        [LessonType.EXAM]: <FileText className={size} />,
        [LessonType.ASSIGNMENT]: <ClipboardList className={size} />,
        [LessonType.LINK]: <LinkIcon className={size} />,
        [LessonType.LIVE_SESSION]: <Radio className={size} />,
    }
    return icons[type] ?? <BookOpen className={size} />
}

function formatDuration(minutes?: number) {
    if (!minutes) return null
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h === 0) return `${m}m`
    return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/** Detect video provider from URL */
function detectProvider(url: string): VideoProvider {
    if (url.includes('youtube.com') || url.includes('youtu.be')) return VideoProvider.YOUTUBE
    if (url.includes('vimeo.com')) return VideoProvider.VIMEO
    return VideoProvider.CUSTOM
}

/** Convert youtube watch URL to embed URL */
function toEmbedUrl(url: string, provider: VideoProvider): string {
    if (provider === VideoProvider.YOUTUBE) {
        const match = url.match(/(?:v=|youtu\.be\/)([^&?/]+)/)
        if (match) return `https://www.youtube.com/embed/${match[1]}?rel=0&modestbranding=1`
    }
    if (provider === VideoProvider.VIMEO) {
        const match = url.match(/vimeo\.com\/(\d+)/)
        if (match) return `https://player.vimeo.com/video/${match[1]}`
    }
    return url
}

// ── Video Player ───────────────────────────────────────────────────────────

function VideoPlayer({ lesson }: { lesson: Lesson }) {
    const url = lesson.videoUrl ?? ''
    const provider = lesson.videoProvider as VideoProvider
        ?? detectProvider(url)

    if (!url) {
        return (
            <div className="w-full aspect-video bg-gray-900 rounded-xl flex items-center justify-center">
                <div className="text-center text-gray-400">
                    <Video className="h-12 w-12 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">No video URL provided</p>
                </div>
            </div>
        )
    }

    // Self-hosted / custom — use HTML5 video element
    if (provider === VideoProvider.CUSTOM) {
        return (
            <video
                src={url}
                controls
                className="w-full aspect-video rounded-xl bg-black"
                controlsList="nodownload"
            />
        )
    }

    // YouTube / Vimeo — iframe embed
    return (
        <div className="w-full aspect-video rounded-xl overflow-hidden bg-black">
            <iframe
                src={toEmbedUrl(url, provider)}
                className="w-full h-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                title={lesson.title}
            />
        </div>
    )
}

// ── Text Content ───────────────────────────────────────────────────────────

// ── Text Content ───────────────────────────────────────────────────────────

function TextContent({ lesson, orgId }: { lesson: Lesson; orgId: string }) {
    const [content, setContent] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const { RichContentRenderer } = require('@/components/ui/rich-content-renderer')
    const { contentService } = require('@/lib/services/content.service')

    useEffect(() => {
        const fetchContent = async () => {
            if (!lesson.contentId) {
                setLoading(false)
                return
            }

            try {
                const fetchedContent = await contentService.getById(orgId, lesson.contentId)
                setContent(fetchedContent)
            } catch (error) {
                console.error('Failed to fetch content:', error)
            } finally {
                setLoading(false)
            }
        }

        fetchContent()
    }, [lesson.contentId, orgId])

    if (loading) {
        return (
            <div className="space-y-4">
                <Skeleton className="h-8 w-3/4" />
                <Skeleton className="h-32 w-full" />
                <Skeleton className="h-48 w-full" />
            </div>
        )
    }

    // If no contentId, fall back to description
    if (!lesson.contentId || !content) {
        return (
            <div className="prose prose-sm sm:prose max-w-none">
                {lesson.description ? (
                    <div
                        className="text-gray-700 leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: lesson.description }}
                    />
                ) : (
                    <div className="text-center py-12 text-gray-400">
                        <FileText className="h-10 w-10 mx-auto mb-2 opacity-40" />
                        <p>No text content available for this lesson.</p>
                    </div>
                )}
            </div>
        )
    }

    // Render rich content from Content module
    return (
        <div className="space-y-6">
            {content.title && (
                <div className="pb-4 border-b">
                    <h2 className="text-xl font-semibold text-gray-900">{content.title}</h2>
                    {content.description && (
                        <p className="text-sm text-gray-500 mt-1">{content.description}</p>
                    )}
                </div>
            )}
            <RichContentRenderer content={content.body} />
        </div>
    )
}

// ── Link Content ───────────────────────────────────────────────────────────

function LinkContent({ lesson }: { lesson: Lesson }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <div className="h-16 w-16 rounded-2xl bg-cyan-50 flex items-center justify-center">
                <ExternalLink className="h-8 w-8 text-cyan-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{lesson.title}</h3>
            {lesson.description && (
                <p className="text-sm text-gray-500 text-center max-w-md">{lesson.description}</p>
            )}
            {lesson.linkUrl ? (

                <a href={lesson.linkUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-xl font-medium hover:bg-blue-700 transition-colors"
                >
                    <ExternalLink className="h-4 w-4" /> Open Resource
                </a>
            ) : (
                <p className="text-sm text-gray-400">No link provided</p>
            )
            }
        </div >
    )
}

// ── Live Session Content ───────────────────────────────────────────────────

function LiveSessionContent({ lesson }: { lesson: Lesson }) {
    return (
        <div className="flex flex-col items-center justify-center py-16 space-y-4">
            <div className="h-16 w-16 rounded-2xl bg-pink-50 flex items-center justify-center">
                <Radio className="h-8 w-8 text-pink-600" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900">{lesson.title}</h3>
            {lesson.description && (
                <p className="text-sm text-gray-500 text-center max-w-md">{lesson.description}</p>
            )}
            <Badge variant="outline" className="text-sm bg-pink-50 text-pink-700 border-pink-200">
                Live Session
            </Badge>
            <p className="text-xs text-gray-400">Check the Live Sessions page for the meeting link and schedule.</p>
            <Link href="/dashboard/live-sessions">
                <Button variant="outline" className="gap-2">
                    <ExternalLink className="h-4 w-4" /> View Live Sessions
                </Button>
            </Link>
        </div>
    )
}

// ── Quiz Player ────────────────────────────────────────────────────────────

function QuizPlayer({
    lesson,
    orgId,
}: {
    lesson: Lesson
    orgId: string
}) {
    const { toast } = useToast()
    const [quiz, setQuiz] = useState<Quiz | null>(null)
    const [loading, setLoading] = useState(true)
    const [answers, setAnswers] = useState<Record<string, any>>({})
    const [result, setResult] = useState<any>(null)
    const [submitting, setSubmitting] = useState(false)
    const [started, setStarted] = useState(false)

    useEffect(() => {
        if (!lesson.examId) { setLoading(false); return }
        quizzesService.getOne(lesson.examId, orgId)
            .then(setQuiz)
            .catch(() => { })
            .finally(() => setLoading(false))
    }, [lesson.examId, orgId])

    const handleSubmit = async () => {
        if (!quiz) return
        setSubmitting(true)
        try {
            const attempt = await quizzesService.submit(quiz.id, orgId, answers)
            setResult(attempt)
            toast({
                title: attempt.passed ? '🎉 Quiz passed!' : 'Quiz submitted',
                description: `Score: ${Math.round(attempt.percentage ?? 0)}%`,
            })
        } catch (err: any) {
            toast({ title: 'Submission failed', description: err.message, variant: 'destructive' })
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <Skeleton className="h-64 w-full rounded-xl" />

    if (!quiz) {
        return (
            <div className="text-center py-12 text-gray-400">
                <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No quiz linked to this lesson yet.</p>
            </div>
        )
    }

    // Result screen
    if (result) {
        return (
            <div className="max-w-lg mx-auto text-center py-10 space-y-5">
                <div className={`h-20 w-20 rounded-full mx-auto flex items-center justify-center ${result.passed ? 'bg-green-100' : 'bg-red-100'
                    }`}>
                    {result.passed
                        ? <Award className="h-10 w-10 text-green-600" />
                        : <RotateCcw className="h-10 w-10 text-red-500" />}
                </div>
                <div>
                    <h3 className="text-2xl font-bold text-gray-900">
                        {result.passed ? 'Well done!' : 'Not quite!'}
                    </h3>
                    <p className="text-gray-500 mt-1">
                        You scored <span className="font-semibold text-gray-800">{Math.round(result.percentage ?? 0)}%</span>
                        {' '}(passing: {quiz.passingScore}%)
                    </p>
                </div>

                {/* Per-question breakdown */}
                {result.answers?.length > 0 && (
                    <div className="text-left space-y-3 mt-4">
                        {result.answers.map((a: any, i: number) => (
                            <div
                                key={a.id}
                                className={`p-3 rounded-xl border text-sm ${a.isCorrect ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'
                                    }`}
                            >
                                <div className="flex items-start gap-2">
                                    {a.isCorrect
                                        ? <CheckCircle className="h-4 w-4 text-green-600 shrink-0 mt-0.5" />
                                        : <X className="h-4 w-4 text-red-500 shrink-0 mt-0.5" />}
                                    <div className="flex-1">
                                        <p className="font-medium text-gray-800">{a.question?.question}</p>
                                        <p className="text-xs text-gray-500 mt-1">
                                            Your answer: <span className="font-medium">{String(a.answer)}</span>
                                        </p>
                                        {!a.isCorrect && a.question?.explanation && (
                                            <p className="text-xs text-gray-600 mt-1 italic">{a.question.explanation}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                <Button
                    onClick={() => { setResult(null); setAnswers({}); setStarted(false) }}
                    variant="outline"
                    className="gap-2"
                >
                    <RotateCcw className="h-4 w-4" /> Try Again
                </Button>
            </div>
        )
    }

    // Start screen
    if (!started) {
        return (
            <div className="max-w-md mx-auto text-center py-10 space-y-5">
                <div className="h-16 w-16 rounded-2xl bg-orange-50 flex items-center justify-center mx-auto">
                    <ClipboardList className="h-8 w-8 text-orange-600" />
                </div>
                <div>
                    <h3 className="text-xl font-bold text-gray-900">{quiz.title}</h3>
                    {quiz.description && (
                        <p className="text-sm text-gray-500 mt-2">{quiz.description}</p>
                    )}
                </div>
                <div className="flex items-center justify-center gap-6 text-sm text-gray-500">
                    <span className="flex items-center gap-1">
                        <ClipboardList className="h-4 w-4" />
                        {quiz.questionCount ?? quiz.questions?.length ?? 0} questions
                    </span>
                    {quiz.timeLimit && (
                        <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" /> {quiz.timeLimit} min
                        </span>
                    )}
                    <span>Pass: {quiz.passingScore}%</span>
                </div>
                <Button
                    className="bg-blue-600 hover:bg-blue-700 gap-2"
                    onClick={() => setStarted(true)}
                >
                    <Play className="h-4 w-4" /> Start Quiz
                </Button>
            </div>
        )
    }

    // Question list
    const questions = quiz.questions ?? []
    const answered = Object.keys(answers).length
    const total = questions.length

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">{quiz.title}</h3>
                <span className="text-sm text-gray-500">{answered}/{total} answered</span>
            </div>
            <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                    className="h-full bg-blue-500 rounded-full transition-all"
                    style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
                />
            </div>

            {/* Questions */}
            {questions.map((q, idx) => (
                <div key={q.id} className="p-5 border rounded-xl space-y-4">
                    <div className="flex items-start gap-3">
                        <span className="h-6 w-6 rounded-full bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {idx + 1}
                        </span>
                        <p className="font-medium text-gray-900 leading-snug">{q.question}</p>
                    </div>

                    {/* Multiple choice */}
                    {q.type === 'MULTIPLE_CHOICE' && Array.isArray(q.options) && (
                        <div className="space-y-2 ml-9">
                            {q.options.map((opt: any, oi: number) => {
                                const optStr = String(opt)
                                const selected = answers[q.id] === optStr
                                return (
                                    <button
                                        key={oi}
                                        onClick={() => setAnswers(p => ({ ...p, [q.id]: optStr }))}
                                        className={`w-full text-left p-3 rounded-xl border text-sm transition-all ${selected
                                            ? 'border-blue-500 bg-blue-50 text-blue-800 font-medium'
                                            : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50 text-gray-700'
                                            }`}
                                    >
                                        <span className="font-semibold mr-2 text-gray-400">
                                            {String.fromCharCode(65 + oi)}.
                                        </span>
                                        {optStr}
                                    </button>
                                )
                            })}
                        </div>
                    )}

                    {/* True / False */}
                    {q.type === 'TRUE_FALSE' && (
                        <div className="flex gap-3 ml-9">
                            {['true', 'false'].map(val => (
                                <button
                                    key={val}
                                    onClick={() => setAnswers(p => ({ ...p, [q.id]: val }))}
                                    className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-all ${answers[q.id] === val
                                        ? 'border-blue-500 bg-blue-50 text-blue-800'
                                        : 'border-gray-200 hover:border-gray-300 text-gray-700'
                                        }`}
                                >
                                    {val === 'true' ? '✓ True' : '✗ False'}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Short answer */}
                    {(q.type === 'SHORT_ANSWER' || q.type === 'ESSAY') && (
                        <Textarea
                            placeholder="Type your answer here..."
                            value={answers[q.id] ?? ''}
                            onChange={e => setAnswers(p => ({ ...p, [q.id]: e.target.value }))}
                            rows={q.type === 'ESSAY' ? 5 : 2}
                            className="ml-9 resize-none text-sm"
                        />
                    )}
                </div>
            ))}

            <Button
                className="w-full bg-blue-600 hover:bg-blue-700 h-11"
                onClick={handleSubmit}
                disabled={submitting || answered === 0}
            >
                {submitting
                    ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Submitting…</>
                    : `Submit Quiz (${answered}/${total} answered)`}
            </Button>
        </div>
    )
}

// ── Assignment Content ─────────────────────────────────────────────────────

function AssignmentContent({
    lesson,
    orgId,
}: {
    lesson: Lesson
    orgId: string
}) {
    const { toast } = useToast()
    const [assignment, setAssignment] = useState<Assignment | null>(null)
    const [loading, setLoading] = useState(true)
    const [fileUrl, setFileUrl] = useState('')
    const [submitting, setSubmitting] = useState(false)
    const [submitted, setSubmitted] = useState(false)

    useEffect(() => {
        if (!lesson.examId) { setLoading(false); return }
        assignmentsService.getOne(lesson.examId, orgId)
            .then(setAssignment)
            .catch(() => { })
            .finally(() => setLoading(false))
    }, [lesson.examId, orgId])

    const handleSubmit = async () => {
        if (!assignment || !fileUrl.trim()) return
        setSubmitting(true)
        try {
            await assignmentsService.submit(assignment.id, orgId, { fileUrl: fileUrl.trim() })
            setSubmitted(true)
            toast({ title: 'Assignment submitted!' })
        } catch (err: any) {
            toast({ title: 'Failed', description: err.message, variant: 'destructive' })
        } finally {
            setSubmitting(false)
        }
    }

    if (loading) return <Skeleton className="h-48 w-full rounded-xl" />

    if (!assignment) {
        return (
            <div className="text-center py-12 text-gray-400">
                <ClipboardList className="h-10 w-10 mx-auto mb-2 opacity-40" />
                <p className="text-sm">No assignment linked to this lesson.</p>
            </div>
        )
    }

    return (
        <div className="max-w-2xl mx-auto space-y-6">
            <div className="p-5 bg-orange-50 border border-orange-100 rounded-2xl space-y-3">
                <div className="flex items-center gap-2">
                    <ClipboardList className="h-5 w-5 text-orange-600" />
                    <h3 className="font-semibold text-gray-900">{assignment.title}</h3>
                </div>
                {assignment.description && (
                    <p className="text-sm text-gray-700 leading-relaxed">{assignment.description}</p>
                )}
                <div className="flex items-center gap-4 text-xs text-gray-500">
                    {assignment.dueDate && (
                        <span className="flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            Due {new Date(assignment.dueDate).toLocaleDateString('en-NG', {
                                day: 'numeric', month: 'short', year: 'numeric',
                            })}
                        </span>
                    )}
                    {assignment.totalMarks && (
                        <span className="flex items-center gap-1">
                            <Award className="h-3.5 w-3.5" />
                            {assignment.totalMarks} marks
                        </span>
                    )}
                </div>
                {assignment.fileUrl && (

                    <a href={assignment.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:underline"
                    >
                        <ExternalLink className="h-3.5 w-3.5" /> Download brief
                    </a>
                )}
            </div>

            {submitted ? (
                <div className="text-center py-8 space-y-3">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto" />
                    <p className="font-semibold text-gray-900">Assignment Submitted!</p>
                    <p className="text-sm text-gray-500">Your instructor will review and grade your work.</p>
                </div>
            ) : (
                <div className="space-y-3">
                    <label className="block text-sm font-medium text-gray-700">
                        Submission URL <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="url"
                        placeholder="https://drive.google.com/your-file-link"
                        value={fileUrl}
                        onChange={e => setFileUrl(e.target.value)}
                        className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <p className="text-xs text-gray-400">
                        Upload your work to Google Drive, Dropbox, or any file sharing service and paste the link here.
                    </p>
                    <Button
                        className="w-full bg-blue-600 hover:bg-blue-700 h-11"
                        onClick={handleSubmit}
                        disabled={submitting || !fileUrl.trim()}
                    >
                        {submitting
                            ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Submitting…</>
                            : 'Submit Assignment'}
                    </Button>
                </div>
            )}
        </div>
    )
}

// ── Lesson Content Router ──────────────────────────────────────────────────

// ── Lesson Content Router ──────────────────────────────────────────────────

function LessonContent({
    lesson,
    orgId,
}: {
    lesson: Lesson
    orgId: string
}) {
    switch (lesson.type) {
        case LessonType.VIDEO:
            return (
                <div className="space-y-6">
                    <VideoPlayer lesson={lesson} />
                    {lesson.description && (
                        <div className="prose prose-sm max-w-none">
                            <h4 className="text-base font-semibold text-gray-900 mb-2">About this lesson</h4>
                            <p className="text-gray-600 leading-relaxed">{lesson.description}</p>
                        </div>
                    )}
                </div>
            )
        case LessonType.TEXT:
            return <TextContent lesson={lesson} orgId={orgId} />  // ✅ Pass orgId
        case LessonType.QUIZ:
            return <QuizPlayer lesson={lesson} orgId={orgId} />
        case LessonType.EXAM:
            return <QuizPlayer lesson={lesson} orgId={orgId} />
        case LessonType.ASSIGNMENT:
            return <AssignmentContent lesson={lesson} orgId={orgId} />
        case LessonType.LINK:
            return <LinkContent lesson={lesson} />
        case LessonType.LIVE_SESSION:
            return <LiveSessionContent lesson={lesson} />
        default:
            return (
                <div className="text-center py-12 text-gray-400">
                    <BookOpen className="h-10 w-10 mx-auto mb-2 opacity-40" />
                    <p className="text-sm">Unknown lesson type</p>
                </div>
            )
    }
}

// ── Sidebar: Module + Lesson tree ──────────────────────────────────────────

function CourseSidebar({
    course,
    modules,
    currentLessonId,
    completedLessons,
    onSelectLesson,
    overallProgress,
    open,
    onClose,
}: {
    course: Course
    modules: ModuleWithLessons[]
    currentLessonId: string
    completedLessons: LessonProgress
    onSelectLesson: (lesson: Lesson) => void
    overallProgress: number
    open: boolean
    onClose: () => void
}) {
    const [expandedModules, setExpandedModules] = useState<Set<string>>(
        () => {
            // Auto-expand the module that contains the current lesson
            const initial = new Set<string>()
            modules.forEach(mod => {
                if (mod.lessons?.some(l => l.id === currentLessonId)) {
                    initial.add(mod.id)
                }
            })
            // If none found, expand first module
            if (initial.size === 0 && modules[0]) initial.add(modules[0].id)
            return initial
        }
    )

    const toggleModule = (modId: string) => {
        setExpandedModules(prev => {
            const next = new Set(prev)
            next.has(modId) ? next.delete(modId) : next.add(modId)
            return next
        })
    }

    const totalLessons = modules.reduce((s, m) => s + (m.lessons?.length ?? 0), 0)
    const completedCount = Object.values(completedLessons).filter(Boolean).length

    return (
        <>
            {/* Mobile backdrop */}
            {open && (
                <div
                    className="fixed inset-0 bg-black/40 z-40 lg:hidden"
                    onClick={onClose}
                />
            )}

            <aside className={`
        fixed top-0 left-0 h-full z-50 w-80 bg-white border-r border-gray-200
        flex flex-col transition-transform duration-300
        lg:static lg:z-auto lg:translate-x-0 lg:h-screen lg:sticky lg:top-0
        ${open ? 'translate-x-0' : '-translate-x-full'}
      `}>

                {/* Sidebar header */}
                <div className="p-4 border-b bg-gray-50/80 shrink-0">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                                Course Content
                            </p>
                            <p className="text-sm font-semibold text-gray-900 line-clamp-2 leading-snug">
                                {course.title}
                            </p>
                        </div>
                        <button
                            onClick={onClose}
                            className="lg:hidden shrink-0 text-gray-400 hover:text-gray-600 mt-0.5"
                        >
                            <X className="h-5 w-5" />
                        </button>
                    </div>

                    {/* Overall progress */}
                    <div className="mt-3 space-y-1.5">
                        <div className="flex justify-between text-xs text-gray-500">
                            <span>{completedCount} / {totalLessons} lessons</span>
                            <span className="font-medium">{Math.round(overallProgress)}%</span>
                        </div>
                        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-blue-500 rounded-full transition-all duration-500"
                                style={{ width: `${overallProgress}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Module + lesson list */}
                <div className="flex-1 overflow-y-auto">
                    {modules.map((mod, modIndex) => {
                        const isExpanded = expandedModules.has(mod.id)
                        const modLessons = mod.lessons ?? []
                        const modCompleted = modLessons.filter(l => completedLessons[l.id]).length
                        const modTotal = modLessons.length
                        const isCurrentMod = modLessons.some(l => l.id === currentLessonId)

                        return (
                            <div key={mod.id} className="border-b border-gray-100 last:border-0">
                                {/* Module header */}
                                <button
                                    onClick={() => toggleModule(mod.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors ${isCurrentMod
                                        ? 'bg-blue-50/60'
                                        : 'hover:bg-gray-50'
                                        }`}
                                >
                                    <div className={`h-7 w-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold ${isCurrentMod ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-500'
                                        }`}>
                                        {modIndex + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className={`text-sm font-semibold leading-snug truncate ${isCurrentMod ? 'text-blue-800' : 'text-gray-800'
                                            }`}>
                                            {mod.title}
                                        </p>
                                        <p className="text-xs text-gray-400 mt-0.5">
                                            {modCompleted}/{modTotal} completed
                                        </p>
                                    </div>
                                    {isExpanded
                                        ? <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" />
                                        : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
                                </button>

                                {/* Lessons */}
                                {isExpanded && (
                                    <div className="bg-gray-50/50">
                                        {modLessons.length === 0 ? (
                                            <p className="px-12 py-2 text-xs text-gray-400 italic">No lessons yet</p>
                                        ) : (
                                            modLessons.map((lesson) => {
                                                const isCurrent = lesson.id === currentLessonId
                                                const isCompleted = completedLessons[lesson.id]

                                                return (
                                                    <button
                                                        key={lesson.id}
                                                        onClick={() => { onSelectLesson(lesson); onClose() }}
                                                        className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors border-l-2 ${isCurrent
                                                            ? 'border-blue-500 bg-blue-50 text-blue-800'
                                                            : isCompleted
                                                                ? 'border-transparent hover:bg-gray-100 text-gray-600'
                                                                : 'border-transparent hover:bg-gray-100 text-gray-700'
                                                            }`}
                                                    >
                                                        {/* Status icon */}
                                                        <div className="shrink-0">
                                                            {isCompleted ? (
                                                                <CheckCircle className="h-4 w-4 text-green-500" />
                                                            ) : isCurrent ? (
                                                                <div className="h-4 w-4 rounded-full border-2 border-blue-500 flex items-center justify-center">
                                                                    <div className="h-2 w-2 rounded-full bg-blue-500" />
                                                                </div>
                                                            ) : (
                                                                <Circle className="h-4 w-4 text-gray-300" />
                                                            )}
                                                        </div>

                                                        {/* Lesson info */}
                                                        <div className="flex-1 min-w-0">
                                                            <p className={`text-xs font-medium leading-snug truncate ${isCurrent ? 'text-blue-800' : 'text-gray-700'
                                                                }`}>
                                                                {lesson.title}
                                                            </p>
                                                            <div className="flex items-center gap-2 mt-0.5">
                                                                <span className={`${isCurrent ? 'text-blue-500' : 'text-gray-400'}`}>
                                                                    {getLessonIcon(lesson.type, 'h-3 w-3')}
                                                                </span>
                                                                {lesson.duration && (
                                                                    <span className="text-xs text-gray-400">
                                                                        {formatDuration(lesson.duration)}
                                                                    </span>
                                                                )}
                                                                {lesson.isOptional && (
                                                                    <span className="text-xs text-gray-300">optional</span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </button>
                                                )
                                            })
                                        )}
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </aside>
        </>
    )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function CourseLearnPage() {
    const { courseId } = useParams<{ courseId: string }>()
    const { org: activeOrg, user } = useAuth()
    const { toast } = useToast()
    const router = useRouter()

    // Data
    const [course, setCourse] = useState<Course | null>(null)
    const [modules, setModules] = useState<ModuleWithLessons[]>([])
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
    const [completedLessons, setCompletedLessons] = useState<LessonProgress>({})
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // UI
    const [sidebarOpen, setSidebarOpen] = useState(false)
    const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null)
    const [markingComplete, setMarkingComplete] = useState(false)

    const contentRef = useRef<HTMLDivElement>(null)

    // ── Fetch ──────────────────────────────────────────────────────────────

    // useEffect(() => {
    //     const load = async () => {
    //         const slug = courseId; // param is slug
    //         if (!slug) return;
    //         setLoading(true);
    //         setError(null);

    //         try {
    //             // 1. Resolve slug → real course
    //             let courseData: Course | null = null;
    //             let realCourseId: string | null = null;

    //             if (activeOrg?.id) {
    //                 try {
    //                     courseData = await coursesService.getBySlug(activeOrg.id, slug);
    //                 } catch (err: any) {
    //                     if (err.response?.status === 404 || err.response?.status === 403) {
    //                         courseData = await coursesService.getPublicCourseBySlug(slug);
    //                     } else {
    //                         throw err;
    //                     }
    //                 }
    //             } else {
    //                 courseData = await coursesService.getPublicCourseBySlug(slug);
    //             }

    //             if (!courseData) throw new Error('Course not found');
    //             realCourseId = courseData.id;
    //             setCourse(courseData);

    //             // 2. Fetch modules with lessons (use real ID and appropriate method)
    //             let modulesData: CourseModule[] = [];
    //             if (activeOrg?.id) {
    //                 modulesData = await modulesService.safeGetCourseModules(realCourseId, activeOrg.id);
    //             } else {
    //                 modulesData = await modulesService.getPublicCourseModules(realCourseId);
    //             }

    //             const modulesWithLessons: ModuleWithLessons[] = modulesData.map(mod => ({
    //                 ...mod,
    //                 lessons: mod.lessons ?? [],
    //             }));
    //             setModules(modulesWithLessons);

    //             // 3. Fetch enrollment globally (no org filter)
    //             const myEnrollments = await enrollmentsService.getMyGlobalEnrollments();
    //             const myEnrollment = myEnrollments.find(e => e.courseId === realCourseId);
    //             if (!myEnrollment) {
    //                 router.push(`/dashboard/e-learning/courses/${slug}`);
    //                 return;
    //             }
    //             setEnrollment(myEnrollment);

    //             // 4. Set first lesson as current
    //             const firstLesson = modulesWithLessons[0]?.lessons?.[0] ?? null;
    //             setCurrentLesson(firstLesson);

    //             // 5. Load progress (use appropriate method)
    //             try {
    //                 let progress;
    //                 if (activeOrg?.id) {
    //                     progress = await coursesService.getProgress(realCourseId, activeOrg.id);
    //                 } else {
    //                     // You need this method – add to coursesService.ts
    //                     progress = await coursesService.getPublicCourseProgress(realCourseId);
    //                 }
    //                 const completed: LessonProgress = {};
    //                 (progress.modules ?? []).forEach((mod: any) => {
    //                     mod.lessons?.forEach((l: any) => {
    //                         if (l.completed) completed[l.id] = true;
    //                     });
    //                 });
    //                 setCompletedLessons(completed);
    //             } catch (err) {
    //                 console.error('Progress load failed:', err);
    //             }
    //         } catch (err: any) {
    //             console.error('Load error:', err);
    //             setError(err.message || 'Failed to load course');
    //         } finally {
    //             setLoading(false);
    //         }
    //     };
    //     load();
    // }, [activeOrg?.id, courseId]);

    useEffect(() => {
        const load = async () => {
            const slug = courseId;
            if (!slug) return;
            setLoading(true);
            setError(null);

            try {
                // 1. Resolve slug → real course
                let courseData: Course | null = null;
                let realCourseId: string | null = null;

                console.log('🔍 Fetching course for slug:', slug, 'orgId:', activeOrg?.id);

                if (activeOrg?.id) {
                    try {
                        courseData = await coursesService.getBySlug(activeOrg.id, slug);
                        console.log('✅ Org course found:', courseData?.id);
                    } catch (err: any) {
                        console.log('⚠️ Org course fetch failed, trying public:', err?.response?.status);
                        if (err.response?.status === 404 || err.response?.status === 403) {
                            courseData = await coursesService.getPublicCourseBySlug(slug);
                            console.log('✅ Public course found:', courseData?.id);
                        } else {
                            throw err;
                        }
                    }
                } else {
                    courseData = await coursesService.getPublicCourseBySlug(slug);
                    console.log('✅ Public course found (no org):', courseData?.id);
                }

                if (!courseData) throw new Error('Course not found');
                realCourseId = courseData.id;
                setCourse(courseData);

                // 2. Fetch modules
                console.log('📦 Fetching modules for course:', realCourseId);
                let modulesData: CourseModule[] = [];
                if (activeOrg?.id) {
                    modulesData = await modulesService.safeGetCourseModules(realCourseId, activeOrg.id);
                } else {
                    modulesData = await modulesService.getPublicCourseModules(realCourseId);
                }
                console.log('📦 Modules received:', modulesData?.length, 'modules');

                // 3. Fetch lessons for each module
                const modulesWithLessons: ModuleWithLessons[] = await Promise.all(
                    modulesData.map(async (mod) => {
                        let lessons: Lesson[] = [];
                        try {
                            if (activeOrg?.id) {
                                lessons = await lessonsService.getModuleLessons(mod.id, activeOrg.id);
                            } else {
                                lessons = await lessonsService.getPublicModuleLessons(mod.id);
                            }
                        } catch (err) {
                            console.warn(`Failed to load lessons for module ${mod.id}:`, err);
                        }
                        return {
                            ...mod,
                            lessons: lessons || [],
                        };
                    })
                );
                console.log('📚 Modules with lessons:', modulesWithLessons.map(m => ({ title: m.title, lessonCount: m.lessons.length })));
                setModules(modulesWithLessons);

                // 4. Check enrollment
                console.log('👤 Checking enrollment for course:', realCourseId);
                let myEnrollment: Enrollment | undefined;
                try {
                    const myEnrollments = await enrollmentsService.getMyGlobalEnrollments();
                    console.log('👤 My enrollments:', myEnrollments?.length || 0);
                    myEnrollment = myEnrollments.find((e: Enrollment) => e.courseId === realCourseId);
                } catch (err) {
                    console.warn('⚠️ Failed to fetch enrollments:', err);
                }

                if (!myEnrollment) {
                    console.log('❌ Not enrolled, redirecting to course page');
                    toast({
                        title: 'Not enrolled',
                        description: 'Please enroll in this course first.',
                        variant: 'destructive',
                    });
                    router.push(`/e-learning/courses/${slug}`);
                    return;
                }
                setEnrollment(myEnrollment);

                // 5. Set first lesson as current
                const firstLesson = modulesWithLessons[0]?.lessons?.[0] ?? null;
                console.log('🎯 First lesson:', firstLesson?.title || 'NONE');
                setCurrentLesson(firstLesson);

                // 6. Load progress
                try {
                    let progress;
                    if (activeOrg?.id) {
                        progress = await coursesService.getProgress(realCourseId, activeOrg.id);
                    } else {
                        progress = await coursesService.getPublicCourseProgress(realCourseId);
                    }
                    const completed: LessonProgress = {};
                    (progress.modules ?? []).forEach((mod: any) => {
                        mod.lessons?.forEach((l: any) => {
                            if (l.completed) completed[l.id] = true;
                        });
                    });
                    setCompletedLessons(completed);
                } catch (err) {
                    console.error('Progress load failed:', err);
                }
            } catch (err: any) {
                console.error('💥 Load error:', err);
                setError(err.message || 'Failed to load course');
            } finally {
                console.log('✅ Load complete, setting loading=false');
                setLoading(false);
            }
        };
        load();
    }, [activeOrg?.id, courseId]);


    // Scroll to top when lesson changes
    useEffect(() => {
        contentRef.current?.scrollTo({ top: 0, behavior: 'smooth' })
    }, [currentLesson?.id])

    // ── Navigation ─────────────────────────────────────────────────────────

    const allLessons = modules.flatMap(m => m.lessons ?? [])
    const currentIndex = allLessons.findIndex(l => l.id === currentLesson?.id)
    const prevLesson = currentIndex > 0 ? allLessons[currentIndex - 1] : null
    const nextLesson = currentIndex < allLessons.length - 1 ? allLessons[currentIndex + 1] : null

    const handleSelectLesson = (lesson: Lesson) => {
        setCurrentLesson(lesson)
        setSidebarOpen(false)
    }

    const handleMarkComplete = async () => {
        if (!activeOrg?.id || !currentLesson || !enrollment) return
        setMarkingComplete(true)
        try {
            await lessonsService.markComplete(currentLesson.id)
            setCompletedLessons(prev => ({ ...prev, [currentLesson.id]: true }))

            // Update enrollment last accessed
            await enrollmentsService.updateLastAccessed(enrollment.id, activeOrg.id)

            toast({ title: '✓ Lesson marked as complete' })

            // Auto-advance to next lesson
            if (nextLesson) {
                setTimeout(() => setCurrentLesson(nextLesson), 600)
            }
        } catch (err: any) {
            toast({ title: 'Failed', description: err.message, variant: 'destructive' })
        } finally {
            setMarkingComplete(false)
        }
    }

    // ── Progress calculation ────────────────────────────────────────────────

    const totalLessons = allLessons.length
    const completedCount = Object.values(completedLessons).filter(Boolean).length
    const overallProgress = totalLessons > 0
        ? (completedCount / totalLessons) * 100
        : 0

    const isCurrentComplete = currentLesson ? completedLessons[currentLesson.id] : false

    // ── Loading ────────────────────────────────────────────────────────────

    if (loading) {
        return (
            <div className="flex h-screen">
                <div className="w-80 border-r p-4 space-y-3 shrink-0">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-2 w-full" />
                    {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
                </div>
                <div className="flex-1 p-8 space-y-4">
                    <Skeleton className="h-8 w-64" />
                    <Skeleton className="w-full aspect-video rounded-2xl" />
                    <Skeleton className="h-20 w-full" />
                </div>
            </div>
        )
    }

    if (error || !course) {
        return (
            <div className="flex items-center justify-center h-screen">
                <div className="text-center space-y-4 p-8">
                    <AlertCircle className="h-12 w-12 text-red-400 mx-auto" />
                    <p className="text-red-700 font-medium">{error ?? 'Course not found'}</p>
                    <Link href={`/dashboard/e-learning/courses/${courseId}`}>
                        <Button variant="outline">← Back to Course</Button>
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="flex h-screen bg-white overflow-hidden">

            {/* ── Sidebar ────────────────────────────────────────────────────── */}
            <CourseSidebar
                course={course}
                modules={modules}
                currentLessonId={currentLesson?.id ?? ''}
                completedLessons={completedLessons}
                onSelectLesson={handleSelectLesson}
                overallProgress={overallProgress}
                open={sidebarOpen}
                onClose={() => setSidebarOpen(false)}
            />

            {/* ── Main content ───────────────────────────────────────────────── */}
            <div className="flex-1 flex flex-col min-w-0 overflow-hidden">

                {/* Top bar */}
                <header className="h-14 border-b bg-white flex items-center px-4 gap-3 shrink-0 z-10">
                    {/* Sidebar toggle (mobile) */}
                    <button
                        onClick={() => setSidebarOpen(true)}
                        className="lg:hidden text-gray-500 hover:text-gray-700"
                    >
                        <Menu className="h-5 w-5" />
                    </button>

                    {/* Back link */}
                    <Link
                        href={`/dashboard/e-learning/courses/${courseId}`}
                        className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
                    >
                        <ArrowLeft className="h-4 w-4" /> Back to overview
                    </Link>

                    <div className="hidden sm:block h-4 w-px bg-gray-200" />

                    {/* Breadcrumb */}
                    <div className="flex-1 min-w-0 hidden sm:block">
                        {currentLesson && (
                            <p className="text-sm text-gray-700 font-medium truncate">
                                {currentLesson.title}
                            </p>
                        )}
                    </div>

                    {/* Progress pill */}
                    <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden sm:flex items-center gap-2 text-xs text-gray-500">
                            <div className="w-24 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                                <div
                                    className="h-full bg-blue-500 rounded-full transition-all"
                                    style={{ width: `${overallProgress}%` }}
                                />
                            </div>
                            <span>{Math.round(overallProgress)}%</span>
                        </div>

                        {/* Complete button */}
                        {currentLesson && !isCurrentComplete && (
                            <Button
                                size="sm"
                                className="bg-green-600 hover:bg-green-700 gap-1.5 h-8 text-xs"
                                onClick={handleMarkComplete}
                                disabled={markingComplete}
                            >
                                {markingComplete
                                    ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                    : <CheckCircle className="h-3.5 w-3.5" />}
                                Mark complete
                            </Button>
                        )}
                        {currentLesson && isCurrentComplete && (
                            <Badge variant="outline" className="text-xs bg-green-50 text-green-700 border-green-200 h-8 px-3">
                                <CheckCircle className="h-3.5 w-3.5 mr-1" /> Completed
                            </Badge>
                        )}
                    </div>
                </header>

                {/* Scrollable content area */}
                <div ref={contentRef} className="flex-1 overflow-y-auto">
                    {currentLesson ? (
                        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8">

                            {/* Lesson header */}
                            <div className="mb-6">
                                <div className="flex items-center gap-2 mb-2 flex-wrap">
                                    {/* Type badge */}
                                    <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${currentLesson.type === LessonType.VIDEO ? 'bg-blue-50 text-blue-700' :
                                        currentLesson.type === LessonType.QUIZ ? 'bg-orange-50 text-orange-700' :
                                            currentLesson.type === LessonType.ASSIGNMENT ? 'bg-purple-50 text-purple-700' :
                                                currentLesson.type === LessonType.LIVE_SESSION ? 'bg-pink-50 text-pink-700' :
                                                    currentLesson.type === LessonType.LINK ? 'bg-cyan-50 text-cyan-700' :
                                                        'bg-green-50 text-green-700'
                                        }`}>
                                        {getLessonIcon(currentLesson.type, 'h-3.5 w-3.5')}
                                        {currentLesson.type.replace(/_/g, ' ')}
                                    </span>
                                    {currentLesson.isOptional && (
                                        <Badge variant="outline" className="text-xs text-gray-400">Optional</Badge>
                                    )}
                                    {currentLesson.duration && (
                                        <span className="text-xs text-gray-400 flex items-center gap-1">
                                            <Clock className="h-3.5 w-3.5" />
                                            {formatDuration(currentLesson.duration)}
                                        </span>
                                    )}
                                </div>

                                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">
                                    {currentLesson.title}
                                </h1>
                            </div>

                            {/* Lesson content */}
                            <LessonContent lesson={currentLesson} orgId={activeOrg!.id} />

                            {/* Bottom mark complete (for long lessons) */}
                            {!isCurrentComplete && (
                                <div className="mt-10 flex justify-center">
                                    <Button
                                        className="bg-green-600 hover:bg-green-700 gap-2 h-11 px-8"
                                        onClick={handleMarkComplete}
                                        disabled={markingComplete}
                                    >
                                        {markingComplete
                                            ? <Loader2 className="h-4 w-4 animate-spin" />
                                            : <CheckCircle className="h-4 w-4" />}
                                        Mark Lesson Complete
                                    </Button>
                                </div>
                            )}

                            {/* Navigation row */}
                            <div className="mt-8 pt-6 border-t flex items-center justify-between gap-4">
                                <Button
                                    variant="outline"
                                    onClick={() => prevLesson && setCurrentLesson(prevLesson)}
                                    disabled={!prevLesson}
                                    className="gap-2"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                    <span className="hidden sm:inline">
                                        {prevLesson ? prevLesson.title : 'Previous'}
                                    </span>
                                    <span className="sm:hidden">Previous</span>
                                </Button>

                                <div className="text-xs text-gray-400 text-center shrink-0">
                                    {currentIndex + 1} / {allLessons.length}
                                </div>

                                {nextLesson ? (
                                    <Button
                                        className="bg-blue-600 hover:bg-blue-700 gap-2"
                                        onClick={() => setCurrentLesson(nextLesson)}
                                    >
                                        <span className="hidden sm:inline">{nextLesson.title}</span>
                                        <span className="sm:hidden">Next</span>
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                ) : (
                                    <Button
                                        variant="outline"
                                        className="gap-2 border-green-300 text-green-700 hover:bg-green-50"
                                        onClick={() => router.push(`/dashboard/e-learning/courses/${courseId}`)}
                                    >
                                        <Award className="h-4 w-4" /> Finish Course
                                    </Button>
                                )}
                            </div>
                        </div>
                    ) : (
                        // No lesson selected
                        <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center px-8 space-y-4">
                            <div className="h-16 w-16 rounded-2xl bg-blue-50 flex items-center justify-center">
                                <BookOpen className="h-8 w-8 text-blue-400" />
                            </div>
                            <h2 className="text-lg font-semibold text-gray-900">{course.title}</h2>
                            <p className="text-sm text-gray-500 max-w-sm">
                                Select a lesson from the sidebar to start learning.
                            </p>
                            <Button
                                className="bg-blue-600 hover:bg-blue-700 gap-2 lg:hidden"
                                onClick={() => setSidebarOpen(true)}
                            >
                                <Menu className="h-4 w-4" /> View Course Content
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    )
}
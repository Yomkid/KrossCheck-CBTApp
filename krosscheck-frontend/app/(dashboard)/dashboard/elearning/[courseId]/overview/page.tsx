'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { lessonsService, LessonType } from '@/lib/services/lessons.service'
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'
import {
    ArrowLeft, BookOpen, Clock, Users, Star, Play,
    CheckCircle, Lock, FileText, ClipboardList, Video,
    Award, Calendar, GraduationCap, Target, Globe,
    ChevronDown, ChevronUp,
} from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────

interface CourseStats {
    totalModules: number
    completedModules: number
    totalLessons: number
    completedLessons: number
    totalAssignments: number
    submittedAssignments: number
    totalQuizzes: number
    completedQuizzes: number
    totalExams: number
    completedExams: number
    totalLiveSessions: number
    upcomingLiveSessions: number
    hasCertificate: boolean
    certificateEligible: boolean
}

// ── Helper Functions ───────────────────────────────────────────────────────

function formatDuration(minutes?: number) {
    if (!minutes) return null
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h === 0) return `${m}m`
    return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function formatPrice(price?: number) {
    if (!price || price === 0) return 'Free'
    return `₦${Number(price).toLocaleString()}`
}

// ── Read More Component ────────────────────────────────────────────────────

function ReadMoreText({ text, maxLength = 300 }: { text: string; maxLength?: number }) {
    const [expanded, setExpanded] = useState(false)
    const shouldTruncate = text.length > maxLength

    const displayText = expanded || !shouldTruncate ? text : text.slice(0, maxLength) + '...'

    return (
        <div>
            <p className="text-gray-600 text-sm leading-relaxed whitespace-pre-line">
                {displayText}
            </p>
            {shouldTruncate && (
                <button
                    onClick={() => setExpanded(!expanded)}
                    className="flex items-center gap-1 text-sm text-blue-600 hover:text-blue-700 mt-2 font-medium"
                >
                    {expanded ? (
                        <>Show less <ChevronUp className="h-4 w-4" /></>
                    ) : (
                        <>Read more <ChevronDown className="h-4 w-4" /></>
                    )}
                </button>
            )}
        </div>
    )
}

// ── Stat Card Component ────────────────────────────────────────────────────

interface StatCardProps {
    title: string
    value: number | string
    total?: number
    icon: React.ReactNode
    status?: 'locked' | 'completed' | 'in-progress' | 'available'
    onClick?: () => void
    href?: string
}

function StatCard({ title, value, total, icon, status = 'available', onClick, href }: StatCardProps) {
    const isLocked = status === 'locked'
    const isCompleted = status === 'completed'

    // Format display value with count in circle
    const displayValue = typeof value === 'number' ? value : value
    const hasCount = typeof value === 'number' && value > 0
    const showProgress = total !== undefined && total > 0

    const content = (
        <div className={`h-24 p-3 rounded-xl transition-all duration-200 ${isLocked ? 'bg-gray-50 opacity-75' : 'bg-white hover:shadow-md'} border border-gray-100 ${onClick || href ? 'cursor-pointer hover:border-blue-200' : ''} flex items-center justify-between`}>
            {/* Left side - Icon and Title */}
            <div className="flex items-center gap-2">
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${isLocked ? 'bg-gray-100 text-gray-400' : 'bg-blue-50 text-blue-600'}`}>
                    {isLocked ? <Lock className="h-3.5 w-3.5" /> : icon}
                </div>
                <div>
                    <p className="text-xs text-gray-500">{title}</p>
                    <div className="flex items-center gap-1">
                        {hasCount ? (
                            <>
                                <span className="text-sm font-semibold text-gray-900">{displayValue}</span>
                                {showProgress && (
                                    <span className="text-xs text-gray-400">/ {total}</span>
                                )}
                            </>
                        ) : (
                            <span className="text-sm font-medium text-gray-700">{displayValue}</span>
                        )}
                    </div>
                </div>
            </div>

            {/* Right side - Number in circle (for numeric values) */}
            {hasCount && (
                <div className={`h-7 w-7 rounded-full flex items-center justify-center shrink-0 ${isCompleted ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
                    {isCompleted ? (
                        <CheckCircle className="h-4 w-4" />
                    ) : (
                        <span className="text-xs font-bold">{displayValue}</span>
                    )}
                </div>
            )}

            {/* Right side - Status icon for non-numeric */}
            {!hasCount && isCompleted && (
                <div className="h-7 w-7 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                    <CheckCircle className="h-4 w-4 text-green-600" />
                </div>
            )}

            {!hasCount && isLocked && (
                <div className="h-7 w-7 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                    <Lock className="h-3.5 w-3.5 text-gray-400" />
                </div>
            )}
        </div>
    )

    if (href) {
        return <Link href={href}>{content}</Link>
    }

    if (onClick) {
        return <button onClick={onClick} className="w-full text-left">{content}</button>
    }

    return content
}

// ── Main Page ──────────────────────────────────────────────────────────────

export default function CourseOverviewPage() {
    const { courseId: slug } = useParams<{ courseId: string }>()
    const { org: activeOrg, user } = useAuth()
    const { toast } = useToast()
    const router = useRouter()

    const [course, setCourse] = useState<Course | null>(null)
    const [modules, setModules] = useState<CourseModule[]>([])
    const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
    const [stats, setStats] = useState<CourseStats>({
        totalModules: 0,
        completedModules: 0,
        totalLessons: 0,
        completedLessons: 0,
        totalAssignments: 0,
        submittedAssignments: 0,
        totalQuizzes: 0,
        completedQuizzes: 0,
        totalExams: 0,
        completedExams: 0,
        totalLiveSessions: 0,
        upcomingLiveSessions: 0,
        hasCertificate: false,
        certificateEligible: false,
    })
    const [loading, setLoading] = useState(true)
    const [error, setError] = useState<string | null>(null)

    // Fetch all data
    useEffect(() => {
        const loadData = async () => {
            if (!slug) return
            setLoading(true)
            setError(null)

            try {
                // 1. Resolve slug → course (real ID)
                let courseData: Course | null = null
                let realCourseId: string | null = null

                if (activeOrg?.id) {
                    // Try org‑scoped slug endpoint first
                    try {
                        courseData = await coursesService.getBySlug(activeOrg.id, slug)
                    } catch (err: any) {
                        if (err.response?.status === 404 || err.response?.status === 403) {
                            courseData = await coursesService.getPublicCourseBySlug(slug)
                        } else {
                            throw err
                        }
                    }
                } else {
                    // No org – only public endpoint
                    courseData = await coursesService.getPublicCourseBySlug(slug)
                }

                if (!courseData) throw new Error('Course not found')
                realCourseId = courseData.id
                setCourse(courseData)

                // 2. Fetch modules (using the appropriate method)
                let modulesData: CourseModule[] = []
                if (activeOrg?.id) {
                    modulesData = await modulesService.safeGetCourseModules(realCourseId, activeOrg.id)
                } else {
                    modulesData = await modulesService.getPublicCourseModules(realCourseId)
                }
                setModules(Array.isArray(modulesData) ? modulesData : [])

                // 3. Fetch enrollment using GLOBAL endpoint (no org filter)
                const myEnrollments = await enrollmentsService.getMyGlobalEnrollments()
                const myEnrollment = myEnrollments.find(e => e.courseId === realCourseId) || null
                setEnrollment(myEnrollment)

                // 4. Compute lesson counts and progress
                const moduleList = Array.isArray(modulesData) ? modulesData : []
                let totalLessons = 0
                let totalAssignments = 0
                let totalQuizzes = 0
                let totalExams = 0
                let totalLiveSessions = 0

                for (const mod of moduleList) {
                    const lessonList = mod.lessons ?? [];
                    totalLessons += lessonList.length;
                    for (const lesson of lessonList) {
                        switch (lesson.type) {
                            case LessonType.ASSIGNMENT: totalAssignments++; break;
                            case LessonType.QUIZ: totalQuizzes++; break;
                            case LessonType.EXAM: totalExams++; break;
                            case LessonType.LIVE_SESSION: totalLiveSessions++; break;
                        }
                    }
                }

                let completedLessons = 0
                if (myEnrollment) {
                    try {
                        // Use the appropriate progress endpoint (org or public)
                        let progress
                        if (activeOrg?.id) {
                            progress = await coursesService.getProgress(realCourseId, activeOrg.id)
                        } else {
                            progress = await coursesService.getPublicCourseProgress(realCourseId)
                        }
                        if (progress.modules) {
                            for (const mod of progress.modules) {
                                if (mod.lessons) {
                                    completedLessons += mod.lessons.filter((l: any) => l.completed).length
                                }
                            }
                        }
                    } catch (err) {
                        console.error('Failed to load progress:', err)
                    }
                }

                setStats({
                    totalModules: moduleList.length,
                    completedModules: 0,
                    totalLessons,
                    completedLessons,
                    totalAssignments,
                    submittedAssignments: 0,
                    totalQuizzes,
                    completedQuizzes: 0,
                    totalExams,
                    completedExams: 0,
                    totalLiveSessions,
                    upcomingLiveSessions: 0,
                    hasCertificate: courseData.hasCertificate,
                    certificateEligible: completedLessons === totalLessons && totalLessons > 0,
                })

            } catch (err: any) {
                console.error('Load error:', err)
                setError(err.message || 'Failed to load course')
            } finally {
                setLoading(false)
            }
        }

        loadData()
    }, [activeOrg?.id, slug])   // ← dependency on slug, not courseId

    const isEnrolled = enrollment?.status === EnrollmentStatus.ACTIVE || enrollment?.status === EnrollmentStatus.COMPLETED
    const progress = stats.totalLessons > 0 ? (stats.completedLessons / stats.totalLessons) * 100 : 0

    const handleStartLearning = () => router.push(`/e-learning/${slug}/learn`)
    const handleContinueLearning = () => router.push(`/e-learning/${slug}/learn`)
    const handleViewCertificate = () => toast({ title: 'Certificate', description: 'Coming soon' })

    if (loading) return <LoadingSkeleton />
    if (error || !course) return <ErrorState error={error} courseId={slug} />

    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                {/* Back Button */}
                <Link href="/dashboard/elearning/my-learning">
                    <button className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 mb-6 transition-colors">
                        <ArrowLeft className="h-4 w-4" />
                        Back to your Courses
                    </button>
                </Link>

                {/* Course Title */}
                <div className="mb-6">
                    <h1 className="text-xl sm:text-xl font-bold text-gray-900 mb-2">{course.title}</h1>
                    {course.subtitle && (
                        <p className="text-gray-500 text-sm">{course.subtitle}</p>
                    )}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

                    {/* LEFT COLUMN - Course Info */}
                    <div className="lg:col-span-1 space-y-6">

                        {/* Course Image - Smaller square box */}
                        <div className="h-72 overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200">
                            {course.thumbnail ? (
                                <img
                                    src={course.thumbnail}
                                    alt={course.title}
                                    className="w-full object-cover"
                                />
                            ) : (
                                <div className="w-full aspect-square flex items-center justify-center">
                                    <BookOpen className="h-16 w-16 text-gray-300" />
                                </div>
                            )}
                        </div>

                        {/* Instructors */}
                        {(course.instructors?.length ?? 0) > 0 && (
                            <div className="bg-white rounded-xl p-5 shadow-sm">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                    Course Instructors
                                </h3>
                                <div className="space-y-3">
                                    {course.instructors.map((instructor) => (
                                        <div key={instructor.id} className="flex items-center gap-3">
                                            <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold">
                                                {instructor.user?.firstName?.[0]?.toUpperCase() ?? instructor.user?.email?.[0]?.toUpperCase() ?? '?'}
                                            </div>
                                            <div>
                                                <p className="font-medium text-gray-900">
                                                    {instructor.user?.firstName
                                                        ? `${instructor.user.firstName} ${instructor.user.lastName ?? ''}`
                                                        : instructor.user?.email?.split('@')[0]}
                                                </p>
                                                <p className="text-xs text-blue-600">{instructor.roleName ?? 'Instructor'}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Course Description with Read More */}
                        {course.description && (
                            <div className="bg-white p-5 shadow">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                    About This Course
                                </h3>
                                <ReadMoreText text={course.description} maxLength={350} />
                            </div>
                        )}

                        {/* Learning Objectives */}
                        {(course.learningObjectives?.length ?? 0) > 0 && (
                            <div className="bg-whit p-5 shadow-sm">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                    What You'll Learn
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {course.learningObjectives?.map((objective, idx) => (
                                        <div key={idx} className="flex items-start gap-2">
                                            <CheckCircle className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
                                            <span className="text-sm text-gray-700">{objective}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Requirements */}
                        {(course.requirements?.length ?? 0) > 0 && (
                            <div className="bg-white p-5 shadow-sm">
                                <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                    Requirements
                                </h3>
                                <ul className="space-y-2">
                                    {course.requirements?.map((req, idx) => (
                                        <li key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                                            <div className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-2" />
                                            {req}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {/* RIGHT COLUMN - Stats & Actions */}
                    <div className="space-y-6">

                        {/* Stats Grid - 2x2 or 2x3? Let's do 3 cards per row on larger screens */}
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                            {/* Modules Stat */}
                            <StatCard
                                title="Modules"
                                value={stats.totalModules}
                                icon={<BookOpen className="h-4 w-4" />}
                                status={stats.totalModules > 0 ? 'available' : 'locked'}
                                href={`/e-learning/${slug}/learn`}
                            />

                            {/* Lessons Stat */}
                            <StatCard
                                title="Lessons"
                                value={stats.completedLessons}
                                total={stats.totalLessons}
                                icon={<Video className="h-4 w-4" />}
                                status={stats.totalLessons > 0 ? 'available' : 'locked'}
                                href={`/e-learning/${slug}/learn`}
                            />

                            {/* Assignments Stat */}
                            <StatCard
                                title="Assignments"
                                value={stats.submittedAssignments}
                                total={stats.totalAssignments}
                                icon={<FileText className="h-4 w-4" />}
                                status={stats.totalAssignments > 0 ? (isEnrolled ? 'available' : 'locked') : 'locked'}
                            />

                            {/* Quizzes Stat */}
                            <StatCard
                                title="Quizzes"
                                value={stats.completedQuizzes}
                                total={stats.totalQuizzes}
                                icon={<ClipboardList className="h-4 w-4" />}
                                status={stats.totalQuizzes > 0 ? (isEnrolled ? 'available' : 'locked') : 'locked'}
                            />

                            {/* Exams Stat */}
                            <StatCard
                                title="Exams"
                                value={stats.completedExams}
                                total={stats.totalExams}
                                icon={<GraduationCap className="h-4 w-4" />}
                                status={stats.totalExams > 0 ? (isEnrolled ? 'available' : 'locked') : 'locked'}
                            />

                            {/* Live Sessions Stat */}
                            <StatCard
                                title="Live"
                                value={stats.upcomingLiveSessions}
                                total={stats.totalLiveSessions}
                                icon={<Calendar className="h-4 w-4" />}
                                status={stats.totalLiveSessions > 0 ? (isEnrolled ? 'available' : 'locked') : 'locked'}
                            />

                            {/* Certificate Stat */}
                            <StatCard
                                title="Certificate"
                                value={stats.certificateEligible ? "Ready" : "Locked"}
                                icon={<Award className="h-4 w-4" />}
                                status={stats.certificateEligible ? 'completed' : 'locked'}
                                onClick={stats.certificateEligible ? handleViewCertificate : undefined}
                            />

                            {/* Final Exam Stat */}
                            <StatCard
                                title="Final Exam"
                                value={course.finalExamId ? (progress === 100 ? "Ready" : "Locked") : "N/A"}
                                icon={<Target className="h-4 w-4" />}
                                status={course.finalExamId && progress === 100 ? 'available' : 'locked'}
                            />
                        </div>

                        {/* Course Features */}
                        <div className="bg-whit p-5 shadow-sm">
                            <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-3">
                                Course Features
                            </h3>
                            <div className="grid grid-cols-2 gap-2">
                                {course.hasCertificate && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Award className="h-4 w-4 text-amber-500" />
                                        <span className="text-xs">Certificate</span>
                                    </div>
                                )}
                                {course.hasDiscussions && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Users className="h-4 w-4 text-blue-500" />
                                        <span className="text-xs">Discussions</span>
                                    </div>
                                )}
                                {course.hasQA && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Star className="h-4 w-4 text-green-500" />
                                        <span className="text-xs">Q&A</span>
                                    </div>
                                )}
                                {course.hasDownloadables && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <FileText className="h-4 w-4 text-purple-500" />
                                        <span className="text-xs">Downloads</span>
                                    </div>
                                )}
                                {course.accessDuration ? (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Clock className="h-4 w-4 text-orange-500" />
                                        <span className="text-xs">{course.accessDuration}d access</span>
                                    </div>
                                ) : (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Globe className="h-4 w-4 text-indigo-500" />
                                        <span className="text-xs">Lifetime</span>
                                    </div>
                                )}
                                {course.estimatedHours && (
                                    <div className="flex items-center gap-2 text-sm text-gray-600">
                                        <Clock className="h-4 w-4 text-gray-500" />
                                        <span className="text-xs">{course.estimatedHours}h</span>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Floating Enrollment Card - Bottom Right Sticky */}
                        <div className="bottom-6">
                            <div className="bg-white rounded-xl border border-gray-100 shadow-lg overflow-hidden">
                                {/* Progress Section */}
                                <div className="p-4">
                                    {isEnrolled ? (
                                        <>
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="text-sm text-gray-500">Your Progress</span>
                                                <span className="text-sm font-semibold text-blue-600">{Math.round(progress)}%</span>
                                            </div>
                                            <Progress value={progress} className="h-2" />
                                            <p className="text-xs text-gray-400 mt-2">
                                                {stats.completedLessons} of {stats.totalLessons} lessons completed
                                            </p>
                                        </>
                                    ) : (
                                        <div className="text-center">
                                            <p className="text-sm text-gray-500 mb-2">Not enrolled yet</p>
                                            <p className="text-xl font-bold text-gray-900 mb-2">{formatPrice(course.price)}</p>
                                            <Button
                                                className="w-full bg-blue-600 hover:bg-blue-700"
                                                onClick={() => router.push(`/e-learning/courses/${slug}`)}
                                            >
                                                Enroll Now
                                            </Button>
                                        </div>
                                    )}
                                </div>

                                {/* Action Buttons */}
                                {isEnrolled && (
                                    <div className="px-4 pb-4 space-y-2">
                                        {progress === 100 ? (
                                            <Button
                                                className="w-full bg-green-600 hover:bg-green-700 gap-2"
                                                onClick={handleViewCertificate}
                                                disabled={!stats.certificateEligible}
                                            >
                                                <Award className="h-4 w-4" />
                                                View Certificate
                                            </Button>
                                        ) : progress > 0 ? (
                                            <Button
                                                className="w-full bg-blue-600 hover:bg-blue-700 gap-2"
                                                onClick={handleContinueLearning}
                                            >
                                                <Play className="h-4 w-4" />
                                                Continue Learning
                                            </Button>
                                        ) : (
                                            <Button
                                                className="w-full bg-blue-600 hover:bg-blue-700 gap-2"
                                                onClick={handleStartLearning}
                                            >
                                                <Play className="h-4 w-4" />
                                                Start Learning
                                            </Button>
                                        )}

                                        {progress > 0 && progress < 100 && (
                                            <p className="text-xs text-center text-gray-400">
                                                You've completed {Math.round(progress)}% of the course
                                            </p>
                                        )}

                                        {progress === 100 && stats.certificateEligible && (
                                            <p className="text-xs text-center text-green-600">
                                                🎉 Congratulations! You've completed the course
                                            </p>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}

// ── Loading Skeleton ───────────────────────────────────────────────────────

function LoadingSkeleton() {
    return (
        <div className="min-h-screen bg-gray-50">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <Skeleton className="h-6 w-32 mb-6" />
                <Skeleton className="h-8 w-3/4 mb-4" />
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                        <Skeleton className="w-80 h-80 rounded-xl" />
                        <Skeleton className="h-32 rounded-xl" />
                        <Skeleton className="h-48 rounded-xl" />
                        <Skeleton className="h-40 rounded-xl" />
                    </div>
                    <div className="space-y-6">
                        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                            {[...Array(8)].map((_, i) => (
                                <Skeleton key={i} className="h-24 rounded-xl" />
                            ))}
                        </div>
                        <Skeleton className="h-32 rounded-xl" />
                        <Skeleton className="h-28 rounded-xl" />
                    </div>
                </div>
            </div>
        </div>
    )
}

// ── Error State ────────────────────────────────────────────────────────────

function ErrorState({ error, courseId }: { error: string | null; courseId: string }) {
    return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <div className="text-center space-y-4 p-8 max-w-md">
                <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto">
                    <BookOpen className="h-8 w-8 text-red-500" />
                </div>
                <h2 className="text-xl font-semibold text-gray-900">Unable to Load Course</h2>
                <p className="text-sm text-gray-500">{error ?? 'Course not found'}</p>
                <div className="flex gap-3 justify-center pt-4">
                    <Link href={`/elearning/courses/${courseId}/`}>
                        <Button variant="outline">Back to Course</Button>
                    </Link>
                    <Link href="/e-learning/courses">
                        <Button className="bg-blue-600 hover:bg-blue-700">Browse Courses</Button>
                    </Link>
                </div>
            </div>
        </div>
    )
}
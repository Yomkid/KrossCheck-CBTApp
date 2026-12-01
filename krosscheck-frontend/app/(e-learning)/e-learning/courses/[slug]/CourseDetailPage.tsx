// app/courses/[slug]/page.tsx
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import Head from 'next/head';
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Star, StarHalf, Users, Clock, BookOpen, Play, CheckCircle,
  ChevronDown, ChevronUp, ChevronRight, Lock, Award,
  Download, Globe, MessageCircle, HelpCircle, FileText,
  Target, Video, Shield, ShoppingCart, Loader2, AlertCircle,
  RefreshCw, Infinity, X, Calendar, BarChart3, Wallet
} from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'
import { useToast } from '@/components/ui/use-toast'
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle, DialogFooter
} from '@/components/ui/dialog'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'
import { Lesson, lessonsService, LessonType } from '@/lib/services/lessons.service'


// ─── Types ──────────────────────────────────────────────────────────────────
interface LessonPreview {
  id: string
  title: string
  type: string
  duration?: number
  order: number
  isLocked: boolean
  allowPreview: boolean
  completed?: boolean
}

// ─── Helpers ────────────────────────────────────────────────────────────────
function formatDuration(minutes?: number): string {
  if (!minutes) return ''
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function formatPrice(price?: number): string {
  if (!price || price === 0) return 'Free'
  return `₦${price.toLocaleString()}`
}

function StarRating({ rating, size = 'sm' }: { rating: number; size?: 'sm' | 'md' }) {
  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.3
  const starClass = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'

  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map(i => {
        const filled = i <= fullStars
        const partial = !filled && i === fullStars + 1 && hasHalf
        return (
          <span key={i} className={`relative ${starClass} inline-block`}>
            <svg viewBox="0 0 20 20" className={starClass} fill="#d1d5db">
              <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
            </svg>
            {(filled || partial) && (
              <svg
                viewBox="0 0 20 20"
                className={`${starClass} absolute inset-0`}
                fill="#f59e0b"
                style={{ clipPath: partial ? `inset(0 ${(1 - (rating % 1)) * 100}% 0 0)` : 'none' }}
              >
                <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
              </svg>
            )}
          </span>
        )
      })}
    </span>
  )
}

// ─── Sticky Navbar ─────────────────────────────────────────────────────────
function CourseStickyNav({
  course,
  isEnrolled,
  enrolling,
  isFree,
  onEnroll,
  onPayNow,
  visible,
}: {
  course: Course
  isEnrolled: boolean
  enrolling: boolean
  isFree: boolean
  onEnroll: () => void
  onPayNow: () => void
  visible: boolean
}) {
  const router = useRouter()

  return (
    <div className={`fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-50 shadow-sm transition-all duration-300 ${visible ? 'translate-y-0 opacity-100' : '-translate-y-full opacity-0'
      }`}>
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between gap-4">
        <Link href="/e-learning/courses" className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 shrink-0">
          <ChevronRight className="h-4 w-4 rotate-180" />
          <span className="hidden sm:inline">Course catalogue</span>
        </Link>
        <span className="text-sm font-semibold text-gray-900 truncate flex-1 min-w-0 hidden sm:block">
          {course.title}
        </span>
        {isEnrolled ? (
          <Button
            onClick={() => router.push(`/dashboard/elearning/${course.slug}/overview`)}
            className="bg-blue-600 hover:bg-blue-700 shrink-0"
            size="sm"
          >
            Go to Course →
          </Button>
        ) : (
          <Button
            onClick={isFree ? onEnroll : onPayNow}
            disabled={enrolling}
            className="bg-blue-600 hover:bg-blue-700 shrink-0"
            size="sm"
          >
            {enrolling ? <Loader2 className="h-4 w-4 animate-spin mr-1" /> : null}
            {isFree ? 'Enroll Free' : `Enroll · ${formatPrice(course.price)}`}
          </Button>
        )}
      </div>
    </div>
  )
}

// ─── Module Accordion ──────────────────────────────────────────────────────
// Update the ModuleSection component in your course detail page:

function ModuleSection({
  module,
  courseId,
  isEnrolled,
  index,
}: {
  module: CourseModule
  courseId: string
  isEnrolled: boolean
  index: number
}) {
  const { org: activeOrg } = useAuth()
  const [open, setOpen] = useState(false)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const loadLessons = useCallback(async () => {
    if (loaded || loading) return
    setLoading(true)
    try {
      let lessonsData: Lesson[] = []

      if (isEnrolled && activeOrg?.id) {
        // Enrolled user — get lessons with progress data
        lessonsData = await lessonsService.getModuleLessons(module.id, activeOrg.id)
      } else {
        // Not enrolled — get public lessons with lock/preview info
        lessonsData = await lessonsService.getPublicModuleLessons(module.id)
      }

      setLessons(lessonsData)
      setLoaded(true)
    } catch (err) {
      console.error('Failed to load lessons:', err)
    } finally {
      setLoading(false)
    }
  }, [module.id, isEnrolled, activeOrg?.id, loaded, loading])

  const getLessonIcon = (type: LessonType, locked: boolean, completed?: boolean) => {
    if (completed) return <CheckCircle className="w-3.5 h-3.5 text-green-500" />
    if (locked) return <Lock className="w-3.5 h-3.5 text-gray-400" />
    switch (type) {
      case LessonType.VIDEO: return <Play className="w-3.5 h-3.5 text-blue-500" />
      case LessonType.TEXT: return <FileText className="w-3.5 h-3.5 text-gray-500" />
      case LessonType.QUIZ: return <BarChart3 className="w-3.5 h-3.5 text-amber-500" />
      case LessonType.EXAM: return <Award className="w-3.5 h-3.5 text-purple-500" />
      case LessonType.ASSIGNMENT: return <FileText className="w-3.5 h-3.5 text-orange-500" />
      case LessonType.LINK: return <Globe className="w-3.5 h-3.5 text-teal-500" />
      case LessonType.LIVE_SESSION: return <Video className="w-3.5 h-3.5 text-red-500" />
      default: return <FileText className="w-3.5 h-3.5 text-gray-500" />
    }
  }

  const getLessonUrl = (lesson: Lesson, isLocked: boolean) => {
    if (isLocked && !lesson.allowPreview) return '#'
    if (isEnrolled) {
      return `/dashboard/elearning/courses/${courseId}/learn/${lesson.id}`
    }
    return `/e-learning/${courseId}/preview/${lesson.id}`
  }




  // Calculate stats from real data
  const completedCount = lessons.filter(l => l.progress?.completed).length
  const totalDuration = lessons.reduce((s, l) => s + (l.duration || l.videoDuration || 0), 0)
  const progressPercent = lessons.length > 0 ? Math.round((completedCount / lessons.length) * 100) : 0

  return (
    <div className="border-t border-gray-50 first:border-t-0">
      <button
        onClick={() => { setOpen(!open); if (!loaded) loadLessons() }}
        className="w-full flex items-center gap-3 px-4 sm:px-6 py-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="text-xs font-bold text-gray-400 w-6 shrink-0">
          {String(index + 1).padStart(2, '0')}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm">{module.title}</p>
          <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
            <span>{module.lessonCount || lessons.length} lessons</span>
            {totalDuration > 0 && (
              <>
                <span className="text-gray-300">·</span>
                <span>{formatDuration(totalDuration)}</span>
              </>
            )}
            {/* Progress bar for enrolled users */}
            {isEnrolled && progressPercent > 0 && (
              <>
                <span className="text-gray-300">·</span>
                <span className="flex items-center gap-2">
                  <span>{completedCount}/{lessons.length}</span>
                  <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${progressPercent}%` }}
                    />
                  </div>
                </span>
              </>
            )}
          </div>
        </div>
        <ChevronDown className={`h-5 w-5 text-gray-400 transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
      </button>

      {open && (
        <div className="bg-gray-50/80">
          {loading ? (
            <div className="p-4 space-y-2">
              {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : lessons.length === 0 ? (
            <div className="p-6 text-center text-gray-400 text-sm">
              No lessons in this module yet.
            </div>
          ) : (
            lessons.map((lesson) => {
              // Determine lock state
              const isLocked = !isEnrolled && !lesson.allowPreview && lesson.order > 2
              const lessonUrl = getLessonUrl(lesson, isLocked)

              return (
                <Link
                  key={lesson.id}
                  href={lessonUrl}
                  className={`flex items-center gap-3 px-4 sm:px-6 py-3 pl-10 sm:pl-12 hover:bg-gray-100 transition-colors ${isLocked ? 'opacity-50 pointer-events-none' : ''
                    }`}
                  onClick={(e) => {
                    if (isLocked) e.preventDefault()
                  }}
                >
                  {/* Icon */}
                  <span className="w-5 shrink-0">
                    {getLessonIcon(lesson.type, isLocked, lesson.progress?.completed)}
                  </span>

                  {/* Title */}
                  <span className="flex-1 text-sm text-gray-800 truncate">
                    {lesson.title}
                  </span>

                  {/* Badges */}
                  <div className="flex items-center gap-2 shrink-0">
                    {/* Preview badge */}
                    {lesson.allowPreview && !isEnrolled && (
                      <Badge variant="outline" className="text-xs bg-blue-50 text-blue-600 border-blue-200">
                        Preview
                      </Badge>
                    )}

                    {/* Completed check */}
                    {lesson.progress?.completed && (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    )}

                    {/* Duration */}
                    <span className="text-xs text-gray-400 w-10 text-right">
                      {formatDuration(lesson.duration || lesson.videoDuration)}
                    </span>
                  </div>
                </Link>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}

// ─── Payment Dialog ────────────────────────────────────────────────────────
function PaymentDialog({
  open, onOpenChange, course, enrolling, onWalletPay, onCardPay,
}: {
  open: boolean; onOpenChange: (open: boolean) => void
  course: Course; enrolling: boolean
  onWalletPay: () => void; onCardPay: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Complete Enrollment</DialogTitle>
            <DialogDescription className="text-blue-100 mt-1">
              Choose your preferred payment method
            </DialogDescription>
          </DialogHeader>
        </div>
        <div className="p-6 space-y-4">
          <div className="bg-gray-50 rounded-xl p-4">
            <p className="font-semibold text-gray-900 text-sm truncate">{course.title}</p>
            <div className="flex justify-between items-center pt-2 mt-2 border-t border-gray-50">
              <span className="text-gray-600 text-sm">Total</span>
              <span className="text-2xl font-bold text-blue-700">{formatPrice(course.price)}</span>
            </div>
          </div>
          <Button onClick={onWalletPay} disabled={enrolling} className="w-full bg-green-600 hover:bg-green-700 h-12">
            {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Wallet className="h-5 w-5 mr-2" />}
            Pay with Wallet
          </Button>
          <Button onClick={onCardPay} disabled={enrolling} className="w-full bg-blue-600 hover:bg-blue-700 h-12">
            {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Shield className="h-5 w-5 mr-2" />}
            Pay with Card / Bank
          </Button>
          <p className="text-xs text-gray-500 text-center">🔒 Secure payment powered by Paystack</p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Video Preview Modal ───────────────────────────────────────────────────
function VideoModal({
  open, onClose, videoUrl, title,
}: {
  open: boolean; onClose: () => void; videoUrl?: string; title: string
}) {
  if (!open) return null

  const getYouTubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/)
    return match?.[1] || null
  }
  const videoId = videoUrl ? getYouTubeId(videoUrl) : null

  return (
    <div className="fixed inset-0 z-[300] bg-black/95 flex items-center justify-center p-4" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 text-white hover:text-gray-300 z-10">
        <X size={32} />
      </button>
      <div className="w-full max-w-4xl" onClick={e => e.stopPropagation()}>
        <div className="mb-3">
          <h3 className="text-white font-semibold text-lg">{title}</h3>
          <p className="text-gray-400 text-sm">Course Preview</p>
        </div>
        <div className="relative pt-[56.25%] rounded-xl overflow-hidden">
          {videoId ? (
            <iframe
              className="absolute inset-0 w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
              allow="autoplay; encrypted-media"
              allowFullScreen
            />
          ) : (
            <div className="absolute inset-0 bg-gray-800 flex items-center justify-center">
              <div className="text-center text-gray-400">
                <Play size={48} className="mx-auto mb-2" />
                <p>No preview available</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── MAIN PAGE COMPONENT ────────────────────────────────────────────────────
export default function CourseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<CourseModule[]>([])
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [showStickyNav, setShowStickyNav] = useState(false)
  const [showPayment, setShowPayment] = useState(false)
  const [showVideo, setShowVideo] = useState(false)
  const [showFullDesc, setShowFullDesc] = useState(false)

  const heroRef = useRef<HTMLDivElement>(null)

  // Intersection Observer for sticky nav
  useEffect(() => {
    const el = heroRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => setShowStickyNav(!entry.isIntersecting),
      { threshold: 0 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [heroRef.current, loading])

  // Fetch course data
  const fetchCourse = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError(null)
    try {
      let courseData: Course
      let modulesData: CourseModule[] = []
      let enrollmentData: Enrollment | null = null

      if (activeOrg?.id) {
        try { courseData = await coursesService.getBySlug(activeOrg.id, slug) }
        catch { courseData = await coursesService.getPublicCourseBySlug(slug) }
        try { modulesData = await modulesService.getCourseModules(courseData.id, activeOrg.id) }
        catch { modulesData = await modulesService.getPublicCourseModules(courseData.id) }
      } else {
        courseData = await coursesService.getPublicCourseBySlug(slug)
        modulesData = await modulesService.getPublicCourseModules(courseData.id)
      }

      if (user) {
        try {
          const enrollments = await enrollmentsService.getMyGlobalEnrollments()
          enrollmentData = enrollments.find((e: any) => e.courseId === courseData.id) || null
        } catch { }
      }

      setCourse(courseData)
      setModules(modulesData)
      setEnrollment(enrollmentData)
    } catch (err: any) {
      setError(err.message || 'Failed to load course')
    } finally {
      setLoading(false)
    }
  }, [slug, activeOrg?.id, user, retryCount])

  useEffect(() => { fetchCourse() }, [fetchCourse])

  // Enrollment handlers
  const handleFreeEnroll = async () => {
    if (!course || !user) { toast({ title: 'Please login first' }); const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
); return }
    setEnrolling(true)
    try {
      const result = await coursesService.enrollInPublicCourse(course.id)
      setEnrollment(result as any)
      toast({ title: 'Enrolled! 🎉' })
    } catch (err: any) { toast({ title: 'Failed', description: err.message, variant: 'destructive' }) }
    finally { setEnrolling(false) }
  }

  const handleWalletPay = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const result = await enrollmentsService.enrollWithWallet(course.id)
      setEnrollment(result)
      toast({ title: 'Payment successful! 🎉' })
      setShowPayment(false)
    } catch (err: any) { toast({ title: 'Failed', description: err.message, variant: 'destructive' }) }
    finally { setEnrolling(false) }
  }

  const handleCardPay = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const { authorizationUrl } = await enrollmentsService.initializeCoursePayment(course.id)
      window.location.href = authorizationUrl
    } catch (err: any) { toast({ title: 'Failed', description: err.message, variant: 'destructive' }) }
    finally { setEnrolling(false) }
  }

  // Add this function inside your component (before the return)
  const generateStructuredData = () => {
    if (!course) return null;

    const totalLessons = modules.reduce((s, m) => s + (m.lessonCount || 0), 0);
    const totalDuration = modules.reduce((s, m) => s + (m.duration || 0), 0);

    // Get thumbnail URL for image
    let imageUrl = course.thumbnail || '/assets/img/krosscheck-og.jpg';
    if (course.videoPreviewUrl) {
      const match = course.videoPreviewUrl.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/);
      if (match) {
        imageUrl = `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`;
      }
    }

    const absoluteImageUrl = imageUrl.startsWith('http')
      ? imageUrl
      : `https://krosscheckapp.com${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;

    return {
      '@context': 'https://schema.org',
      '@type': 'Course',
      name: course.title,
      description: course.description || 'E-learning course on KrossCheck platform',
      provider: {
        '@type': 'Organization',
        name: 'KrossCheck',
        founder: {
          '@type': 'Person',
          name: 'Odewaye Mayomi P.',
        },
      },
      image: absoluteImageUrl,
      url: `https://krosscheckapp.com/courses/${slug}`,
      educationalLevel: 'Intermediate',
      educationalUse: 'Instructional',
      timeRequired: `PT${totalDuration || totalLessons * 30}M`,
      hasCourseInstance: {
        '@type': 'CourseInstance',
        courseMode: 'online',
        courseWorkload: `PT${Math.ceil((totalDuration || totalLessons * 30) / 60)}H`,
        description: 'Self-paced online learning with video lessons, quizzes, and assignments.',
      },
      numberOfCredits: totalLessons > 20 ? 3 : totalLessons > 10 ? 2 : 1,
      teaches: course.title,
      about: {
        '@type': 'Thing',
        name: course.title,
        description: course.description,
      },
      offers: {
        '@type': 'Offer',
        category: 'Education',
        price: course.price || 0,
        priceCurrency: 'NGN',
        availability: 'https://schema.org/InStock',
        validFrom: new Date().toISOString(),
        url: `https://krosscheckapp.com/courses/${slug}`,
      },
      ...(course.instructors && course.instructors.length > 0 && {
        author: course.instructors.map((inst: any) => ({
          '@type': 'Person',
          name: `${inst.user?.firstName || ''} ${inst.user?.lastName || ''}`.trim(),
          jobTitle: 'Instructor',
        })),
      }),
      ...(course.learningObjectives && course.learningObjectives.length > 0 && {
        teaches: course.learningObjectives.join(', '),
      }),
    };
  };


  // Derived state
  const isEnrolled = enrollment?.status === 'ACTIVE' || enrollment?.status === 'COMPLETED'
  const isFree = !course?.price || course.price === 0
  const totalLessons = modules.reduce((s, m) => s + (m.lessonCount || 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration || 0), 0)
  const descLong = (course?.description?.length || 0) > 500

  // Get thumbnail URL
  const getThumbUrl = () => {
    if (course?.videoPreviewUrl) {
      const match = course.videoPreviewUrl.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/)
      if (match) return `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg`
    }
    return course?.thumbnail || '/placeholder-course.jpg'
  }

  // Loading
  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="h-14 bg-white border-b" />
        <div className="bg-gray-900 px-4 py-10">
          <div className="max-w-7xl mx-auto space-y-3">
            <Skeleton className="h-4 w-32 bg-gray-700" />
            <Skeleton className="h-8 w-3/4 bg-gray-700" />
            <Skeleton className="h-5 w-1/2 bg-gray-700" />
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-8 grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 rounded" />
            <Skeleton className="h-64 rounded" />
          </div>
          <Skeleton className="h-[400px] rounded hidden lg:block" />
        </div>
      </div>
    )
  }

  // Error
  if (error || !course) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Course Not Found</h2>
          <p className="text-gray-500 mb-6">{error || 'This course does not exist.'}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => setRetryCount(c => c + 1)} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" /> Try Again
            </Button>
            <Link href="/e-learning/courses"><Button>Browse Courses</Button></Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
    {/* JSON-LD Structured Data */}
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ 
        __html: JSON.stringify(generateStructuredData()) 
      }}
    />
    
    <div className="min-h-screen bg-gray-50">
      {/* Sticky Nav */}
      <CourseStickyNav
        course={course}
        isEnrolled={isEnrolled}
        enrolling={enrolling}
        isFree={isFree}
        onEnroll={handleFreeEnroll}
        onPayNow={() => setShowPayment(true)}
        visible={showStickyNav}
      />

      {/* ═══════ MOBILE: Thumbnail + Info (hidden on desktop) ═══════ */}
      <div className="lg:hidden" ref={heroRef}>
        {/* Breadcrumb */}
        <nav className="px-4 pt-4 pb-2 flex items-center gap-2 text-xs text-gray-500">
          <Link href="/" className="hover:text-blue-600">Home</Link>
          <span>/</span>
          <Link href="/e-learning/courses" className="hover:text-blue-600">Courses</Link>
          {course.categories?.[0] && (
            <>
              <span>/</span>
              <span className="text-gray-700">{course.categories[0].name}</span>
            </>
          )}
        </nav>

        {/* Thumbnail with Play Button */}
        <div
          className="relative w-full cursor-pointer"
          style={{ paddingTop: '56.25%' }}
          onClick={() => setShowVideo(true)}
        >
          <Image
            src={getThumbUrl()}
            alt={course.title}
            fill
            className="object-cover"
          />
          <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
              <Play size={28} className="text-gray-900 fill-gray-900 ml-1" />
            </div>
          </div>
          {course.videoPreviewUrl && (
            <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs px-3 py-1.5 rounded-full backdrop-blur-sm">
              Preview this course
            </span>
          )}
        </div>

        {/* Title & Info */}
        <div className="px-4 pt-4 pb-4 bg-white">
          <h1 className="text-xl font-bold text-gray-900 leading-tight mb-2">{course.title}</h1>
          {course.subtitle && <p className="text-sm text-gray-600 mb-3">{course.subtitle}</p>}

          {/* Rating */}
          <div className="flex items-center gap-3 mb-3">
            {course.averageRating && course.averageRating > 0 && (
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-amber-600">{course.averageRating.toFixed(1)}</span>
                <StarRating rating={course.averageRating} />
                <span className="text-xs text-gray-500">({course.totalReviews?.toLocaleString()})</span>
              </div>
            )}
            <span className="text-xs text-gray-500">
              <strong className="text-gray-900">{course.currentEnrollments?.toLocaleString()}</strong> students
            </span>
          </div>

          {/* Instructor */}
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold">
              {course.instructors?.[0]?.user?.firstName?.[0] || '?'}
            </div>
            <span className="text-sm text-gray-600">
              Course by: <span className="text-blue-600 font-medium">
                {course.instructors?.[0]?.user?.firstName || 'Instructor'}
              </span>
            </span>
          </div>

          {/* Meta */}
          <div className="flex flex-wrap gap-3 text-xs text-gray-500 mb-4">
            <span className="flex items-center gap-1"><Calendar size={12} /> Updated {new Date(course.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
            {course.language && <span className="flex items-center gap-1"><Globe size={12} /> {course.language.toUpperCase()}</span>}
          </div>

          {/* Mobile Enroll Button */}
          <div className="border-t pt-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-2xl font-bold text-gray-900">{formatPrice(course.price)}</span>
            </div>
            {isEnrolled ? (
              <Link href={`/dashboard/elearning/${course.slug}/overview`}>
                <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base">
                  <Play size={16} className="mr-2 fill-white" /> Continue Learning
                </Button>
              </Link>
            ) : (
              <Button
                onClick={isFree ? handleFreeEnroll : () => setShowPayment(true)}
                disabled={enrolling}
                className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base"
              >
                {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
                {isFree ? 'Enroll for Free' : `Enroll Now · ${formatPrice(course.price)}`}
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* ═══════ DESKTOP: Hero Section (hidden on mobile) ═══════ */}
      <div className="hidden lg:block" ref={heroRef}>
        <div className="bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white relative overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 1px)',
              backgroundSize: '40px 40px'
            }} />
          </div>
          <div className="max-w-7xl mx-auto px-6 py-12 lg:py-16 relative z-10">
            <div className="lg:max-w-[60%]">
              <nav className="flex items-center gap-2 text-sm mb-6 text-gray-400">
                <Link href="/" className="hover:text-white">Home</Link><span>/</span>
                <Link href="/e-learning/courses" className="hover:text-white">Courses</Link>
                {course.categories?.[0] && <><span>/</span><span className="text-gray-300">{course.categories[0].name}</span></>}
              </nav>

              {course.isFeatured && (
                <div className="inline-flex items-center gap-1.5 bg-amber-500/15 border border-amber-500/30 rounded-full px-3 py-1 mb-4">
                  <span className="text-amber-400 text-xs">⭐</span>
                  <span className="text-amber-400 text-xs font-bold uppercase tracking-wide">Bestseller</span>
                </div>
              )}

              <h1 className="text-2xl lg:text-4xl font-bold leading-tight mb-4 tracking-tight">{course.title}</h1>
              {course.subtitle && <p className="text-gray-300 text-base mb-6">{course.subtitle}</p>}

              <div className="flex flex-wrap items-center gap-5 mb-6">
                {course.averageRating && course.averageRating > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-bold text-lg">{course.averageRating.toFixed(1)}</span>
                    <StarRating rating={course.averageRating} size="md" />
                    <span className="text-gray-400 text-sm">({course.totalReviews?.toLocaleString()} ratings)</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-gray-300 text-sm"><Users size={16} /><span className="font-semibold text-white">{course.currentEnrollments?.toLocaleString()}</span> students</div>
                {totalLessons > 0 && <div className="flex items-center gap-1.5 text-gray-300 text-sm"><BookOpen size={16} />{totalLessons} lessons</div>}
                {totalDuration > 0 && <div className="flex items-center gap-1.5 text-gray-300 text-sm"><Clock size={16} />{formatDuration(totalDuration)}</div>}
              </div>

              <div className="flex items-center gap-3 mb-4">
                <span className="text-gray-400 text-sm">Created by</span>
                {course.instructors?.map(inst => (
                  <div key={inst.id} className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold">
                      {inst.user?.firstName?.[0] || '?'}
                    </div>
                    <span className="text-gray-300 text-sm">{inst.user?.firstName} {inst.user?.lastName || ''}</span>
                  </div>
                ))}
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-400">
                <span className="flex items-center gap-1"><Calendar size={14} /> Updated {new Date(course.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
                {course.language && <span className="flex items-center gap-1"><Globe size={14} /> {course.language.toUpperCase()}</span>}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════ MAIN CONTENT + SIDEBAR ═══════ */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-24 lg:pb-16">
        <div className="flex flex-col lg:flex-row gap-8 items-start">

          {/* Left Column */}
          <div className="flex-1 pt-6 lg:pt-8 space-y-6 w-full">

            {/* What you'll learn */}
            {course.learningObjectives && course.learningObjectives.length > 0 && (
              <div className="bg-white rounded border border-gray-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
                  {/* <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><Target size={18} /></div> */}
                  <h2 className="text-lg font-bold text-gray-900">What you'll learn</h2>
                </div>
                <div className="p-5">
                  <div className="grid sm:grid-cols-2 gap-3">
                    {course.learningObjectives.map((obj, i) => (
                      <div key={i} className="flex items-start gap-2 text-sm text-gray-700">
                        <CheckCircle size={15} className="text-green-500 mt-0.5 shrink-0" />
                        <span>{String(obj)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Requirements */}
            {course.requirements && course.requirements.length > 0 && (
              <div className="bg-white rounded border border-gray-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
                  {/* <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><FileText size={18} /></div> */}
                  <h2 className="text-lg font-bold text-gray-900">Requirements</h2>
                </div>
                <div className="p-5 space-y-2">
                  {course.requirements.map((req, i) => (
                    <div key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                      <span>{String(req)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {course.description && (
              <div className="bg-white rounded border border-gray-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
                  {/* <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><FileText size={18} /></div> */}
                  <h2 className="text-lg font-bold text-gray-900">Description</h2>
                </div>
                <div className="p-5">
                  <div className={`text-sm text-gray-700 leading-relaxed whitespace-pre-line ${!showFullDesc && descLong ? 'line-clamp-6' : ''}`}>
                    {course.description}
                  </div>
                  {descLong && (
                    <button onClick={() => setShowFullDesc(!showFullDesc)} className="text-blue-600 font-semibold text-sm mt-2 flex items-center gap-1">
                      {showFullDesc ? <><ChevronUp size={14} /> Show Less</> : <><ChevronDown size={14} /> Show More</>}
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Curriculum */}
            <div className="bg-white rounded border border-gray-50 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
                {/* <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><BookOpen size={18} /></div> */}
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Course Curriculum</h2>
                  <p className="text-xs text-gray-500 mt-0.5">{modules.length} sections · {totalLessons} lessons · {formatDuration(totalDuration)} total</p>
                </div>
              </div>
              {modules.length > 0 ? (
                modules.map((mod, i) => (
                  <ModuleSection key={mod.id} module={mod} courseId={course.id} isEnrolled={isEnrolled} index={i} />
                ))
              ) : (
                <div className="p-12 text-center text-gray-400">
                  <BookOpen size={40} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-sm">Curriculum coming soon</p>
                </div>
              )}
            </div>

            {/* Mobile: Course Features */}
            <div className="lg:hidden bg-white rounded border border-gray-50 overflow-hidden">
              <div className="px-5 py-4 border-b border-gray-50">
                <h2 className="text-lg font-bold text-gray-900">Course Features</h2>
              </div>
              <div className="p-5 grid grid-cols-2 gap-3 text-sm text-gray-700">
                {totalLessons > 0 && <span className="flex items-center gap-2"><BookOpen size={15} className="text-blue-500" />{totalLessons} lessons</span>}
                {totalDuration > 0 && <span className="flex items-center gap-2"><Clock size={15} className="text-blue-500" />{formatDuration(totalDuration)}</span>}
                <span className="flex items-center gap-2"><Infinity size={15} className="text-blue-500" />Lifetime access</span>
                {course.hasCertificate && <span className="flex items-center gap-2"><Award size={15} className="text-amber-500" />Certificate</span>}
                {course.hasDownloadables && <span className="flex items-center gap-2"><Download size={15} className="text-blue-500" />Resources</span>}
                {course.hasDiscussions && <span className="flex items-center gap-2"><MessageCircle size={15} className="text-blue-500" />Discussions</span>}
                {course.hasQA && <span className="flex items-center gap-2"><HelpCircle size={15} className="text-green-500" />Q&A Support</span>}
              </div>
            </div>

            {/* Instructors */}
            {course.instructors && course.instructors.length > 0 && (
              <div className="bg-white rounded border border-gray-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50 flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center text-blue-600"><Users size={18} /></div>
                  <h2 className="text-lg font-bold text-gray-900">Instructor{course.instructors.length > 1 ? 's' : ''}</h2>
                </div>
                <div className="p-5 space-y-4">
                  {course.instructors.map(inst => (
                    <div key={inst.id} className="flex items-start gap-4 p-4 bg-gray-50 rounded-xl">
                      <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-lg shrink-0">
                        {inst.user?.firstName?.[0] || '?'}
                      </div>
                      <div>
                        <Link href={`/instructor/${inst.userId}`}>
                          <h3 className="font-semibold text-blue-600 hover:text-blue-700">
                            {inst.user?.firstName} {inst.user?.lastName || ''}
                          </h3>
                        </Link>
                        <p className="text-xs text-gray-500">{inst.roleName || 'Instructor'}</p>
                        <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                          Experienced instructor passionate about teaching and helping students succeed.
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Tags */}
            {course.tags && course.tags.length > 0 && (
              <div className="bg-white rounded border border-gray-50 overflow-hidden">
                <div className="px-5 py-4 border-b border-gray-50">
                  <h2 className="text-lg font-bold text-gray-900">Topics Covered</h2>
                </div>
                <div className="p-5 flex flex-wrap gap-2">
                  {course.tags.map(tag => (
                    <span key={tag.id} className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-600 font-medium hover:bg-blue-50 hover:text-blue-600 transition-colors cursor-pointer">
                      {tag.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right Sidebar - Desktop Only */}
          <div className="hidden lg:block w-[370px] shrink-0 -mt-52 sticky top-20">
            <div className="bg-white rounded border border-gray-50 overflow-hidden shadow-xl shadow-gray-200/50">
              {/* Thumbnail */}
              <div className="relative h-52 cursor-pointer group" onClick={() => setShowVideo(true)}>
                <Image src={getThumbUrl()} alt={course.title} fill className="object-cover group-hover:scale-105 transition-transform duration-500" />
                <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 flex items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
                    <Play size={24} className="text-gray-900 fill-gray-900 ml-0.5" />
                  </div>
                </div>
                {course.videoPreviewUrl && (
                  <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">Preview this course</span>
                )}
              </div>

              <div className="p-6 space-y-5">
                {/* Price */}
                <div className="flex items-baseline justify-between">
                  <span className="text-3xl font-bold text-gray-900">{formatPrice(course.price)}</span>
                  {course.price && course.price > 0 && (
                    <span className="text-sm text-gray-400 line-through">₦{Math.round(course.price * 1.4).toLocaleString()}</span>
                  )}
                </div>

                {/* CTA */}
                {isEnrolled ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 p-3 bg-green-50 rounded-xl border border-green-200">
                      <CheckCircle size={18} className="text-green-600" />
                      <span className="text-sm font-semibold text-green-700">You're enrolled!</span>
                    </div>
                    {enrollment?.progress !== undefined && (
                      <div>
                        <div className="flex justify-between text-xs mb-1"><span className="text-gray-500">Progress</span><span className="font-semibold text-blue-600">{Math.round(enrollment.progress)}%</span></div>
                        <div className="h-2 bg-gray-200 rounded-full overflow-hidden"><div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${enrollment.progress}%` }} /></div>
                      </div>
                    )}
                    <Link href={`/dashboard/elearning/${course.slug}/overview`}>
                      <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12"><Play size={16} className="mr-2 fill-white" />Continue Learning</Button>
                    </Link>
                  </div>
                ) : (
                  <>
                    <Button onClick={isFree ? handleFreeEnroll : () => setShowPayment(true)} disabled={enrolling} className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base">
                      {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <ShoppingCart size={18} className="mr-2" />}
                      {isFree ? 'Enroll for Free' : `Enroll Now · ${formatPrice(course.price)}`}
                    </Button>
                    {!isFree && <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-1"><Shield size={13} /> 30-Day Money-Back Guarantee</p>}
                  </>
                )}

                {/* Course includes */}
                <div className="border-t pt-4 space-y-2.5">
                  <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">This course includes:</p>
                  {totalLessons > 0 && <div className="flex items-center gap-2 text-sm text-gray-700"><BookOpen size={15} className="text-blue-500" />{totalLessons} on-demand lessons</div>}
                  {totalDuration > 0 && <div className="flex items-center gap-2 text-sm text-gray-700"><Clock size={15} className="text-blue-500" />{formatDuration(totalDuration)} of content</div>}
                  <div className="flex items-center gap-2 text-sm text-gray-700"><Infinity size={15} className="text-blue-500" />Full lifetime access</div>                  {course.hasCertificate && <div className="flex items-center gap-2 text-sm text-gray-700"><Award size={15} className="text-amber-500" />Certificate of completion</div>}
                  {course.hasDownloadables && <div className="flex items-center gap-2 text-sm text-gray-700"><Download size={15} className="text-blue-500" />Downloadable resources</div>}
                  {course.hasDiscussions && <div className="flex items-center gap-2 text-sm text-gray-700"><MessageCircle size={15} className="text-blue-500" />Community discussions</div>}
                  {course.hasQA && <div className="flex items-center gap-2 text-sm text-gray-700"><HelpCircle size={15} className="text-green-500" />Q&A with instructors</div>}
                </div>

                {/* Seat availability */}
                {course.enrollmentLimit && (
                  <div className="border-t pt-4 space-y-2">
                    <div className="flex justify-between text-xs">
                      <span className="text-gray-500">Available seats</span>
                      <span className="font-semibold text-gray-900">
                        {course.enrollmentLimit - (course.currentEnrollments || 0)} left of {course.enrollmentLimit}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full transition-all"
                        style={{ width: `${((course.currentEnrollments || 0) / course.enrollmentLimit) * 100}%` }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ═══════ MOBILE FIXED BOTTOM CTA (hidden on desktop) ═══════ */}
      {!isEnrolled && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-50 p-4 shadow-2xl z-40">
          <div className="flex items-center gap-3">
            <div className="shrink-0">
              <p className="text-xl font-bold text-gray-900">{formatPrice(course.price)}</p>
              {!isFree && <p className="text-xs text-gray-500">One-time payment</p>}
            </div>
            <Button
              onClick={isFree ? handleFreeEnroll : () => setShowPayment(true)}
              disabled={enrolling}
              className="flex-1 bg-blue-600 hover:bg-blue-700 h-12 text-base font-semibold"
            >
              {enrolling ? (
                <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Processing...</>
              ) : isFree ? (
                'Enroll for Free'
              ) : (
                `Enroll Now · ${formatPrice(course.price)}`
              )}
            </Button>
          </div>
        </div>
      )}

      {/* ═══════ ENROLLED MOBILE FLOATING BUTTON ═══════ */}
      {isEnrolled && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-50 p-4 shadow-2xl z-40">
          <Link href={`/dashboard/elearning/${course.slug}/overview`}>
            <Button className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base font-semibold">
              <Play size={18} className="mr-2 fill-white" />
              {enrollment?.progress && enrollment.progress > 0 ? 'Continue Learning' : 'Start Course'}
            </Button>
          </Link>
        </div>
      )}

      {/* Payment Dialog */}
      <PaymentDialog
        open={showPayment}
        onOpenChange={setShowPayment}
        course={course}
        enrolling={enrolling}
        onWalletPay={handleWalletPay}
        onCardPay={handleCardPay}
      />

      {/* Video Preview Modal */}
      <VideoModal
        open={showVideo}
        onClose={() => setShowVideo(false)}
        videoUrl={course.videoPreviewUrl}
        title={course.title}
      />
    </div>
    </>
  )
}
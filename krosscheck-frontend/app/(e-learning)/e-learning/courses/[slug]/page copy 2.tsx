// app/courses/[slug]/page.tsx
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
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
  RefreshCw, Infinity, X, Menu, BarChart3, Calendar,
  Wallet
} from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import {
  Dialog, DialogContent, DialogDescription,
  DialogHeader, DialogTitle
} from '@/components/ui/dialog'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'

// ─── Types ──────────────────────────────────────────────────────────────────
interface LessonPreview {
  id: string
  title: string
  type: string
  duration?: number
  order: number
  isLocked: boolean
  allowPreview: boolean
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

function StarRating({ rating, size = 16, showCount = false, count = 0 }: {
  rating: number
  size?: number
  showCount?: boolean
  count?: number
}) {
  const stars = []
  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.3

  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(<Star key={i} size={size} className="text-amber-400 fill-amber-400" />)
    } else if (i === fullStars && hasHalf) {
      stars.push(<StarHalf key={i} size={size} className="text-amber-400 fill-amber-400" />)
    } else {
      stars.push(<Star key={i} size={size} className="text-gray-300" />)
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-bold text-gray-900">{rating.toFixed(1)}</span>
      <div className="flex">{stars}</div>
      {showCount && <span className="text-gray-500 text-sm">({count.toLocaleString()})</span>}
    </div>
  )
}

// ─── Scroll-aware Navbar ─────────────────────────────────────────────────────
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

  if (!visible) return null

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 shadow-sm animate-in slide-in-from-top-full duration-300">
      <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <h2 className="font-bold text-gray-900 truncate text-sm">{course.title}</h2>
          {course.averageRating && (
            <div className="hidden sm:flex items-center gap-1">
              <StarRating rating={course.averageRating} size={12} showCount count={course.totalReviews} />
            </div>
          )}
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <span className="hidden sm:block text-lg font-bold text-gray-900">{formatPrice(course.price)}</span>
          {isEnrolled ? (
            <Button onClick={() => router.push(`/dashboard/elearning/${course.slug}/overview`)} className="bg-blue-600 hover:bg-blue-700">
              Go to Course
            </Button>
          ) : (
            <Button
              onClick={isFree ? onEnroll : onPayNow}
              disabled={enrolling}
              className="bg-blue-600 hover:bg-blue-700"
            >
              {enrolling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {isFree ? 'Enroll Free' : 'Enroll Now'}
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Module Accordion Item ──────────────────────────────────────────────────
function ModuleAccordionItem({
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
  const [lessons, setLessons] = useState<LessonPreview[]>([])
  const [loading, setLoading] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const loadLessons = useCallback(async () => {
    if (loaded) return
    setLoading(true)
    try {
      const { org } = useAuth()
      // Simulated lesson data - replace with actual API call
      const mockLessons: LessonPreview[] = Array.from({ length: module.lessonCount || 3 }, (_, i) => ({
        id: `lesson-${module.id}-${i}`,
        title: `Lesson ${i + 1}: ${['Introduction', 'Core Concepts', 'Advanced Topics', 'Practice', 'Assessment'][i] || 'Content'}`,
        type: ['VIDEO', 'VIDEO', 'TEXT', 'QUIZ', 'ASSIGNMENT'][i] || 'VIDEO',
        duration: [15, 25, 30, 10, 20][i] || 20,
        order: i + 1,
        isLocked: !isEnrolled && i > 1,
        allowPreview: i === 0,
      }))
      setLessons(mockLessons)
      setLoaded(true)
    } catch (err) {
      console.error('Failed to load lessons:', err)
    } finally {
      setLoading(false)
    }
  }, [module.id, isEnrolled, loaded])

  const getLessonIcon = (type: string) => {
    switch (type) {
      case 'VIDEO': return <Play size={14} className="text-blue-500" />
      case 'TEXT': return <FileText size={14} className="text-gray-500" />
      case 'QUIZ': return <BarChart3 size={14} className="text-orange-500" />
      case 'ASSIGNMENT': return <FileText size={14} className="text-purple-500" />
      default: return <FileText size={14} className="text-gray-500" />
    }
  }

  const totalDuration = lessons.reduce((sum, l) => sum + (l.duration || 0), 0)

  return (
    <AccordionItem value={module.id} className="border-t border-gray-100 first:border-t-0">
      <AccordionTrigger
        onClick={loadLessons}
        className="hover:bg-gray-50 px-6 py-4 transition-colors [&[data-state=open]>svg]:rotate-180"
      >
        <div className="flex items-center gap-3 flex-1 min-w-0 text-left">
          <span className="text-xs font-bold text-gray-400 w-6 shrink-0">{String(index + 1).padStart(2, '0')}</span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-gray-900 text-sm truncate">{module.title}</p>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xs text-gray-500">{module.lessonCount || lessons.length} lessons</span>
              {totalDuration > 0 && (
                <>
                  <span className="text-gray-300">•</span>
                  <span className="text-xs text-gray-500">{formatDuration(totalDuration)}</span>
                </>
              )}
            </div>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pb-0">
        {loading ? (
          <div className="px-6 py-4 space-y-2">
            {[...Array(3)].map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (
          <div className="bg-gray-50/50">
            {lessons.map((lesson, idx) => (
              <div
                key={lesson.id}
                className={`flex items-center gap-3 px-6 py-3 hover:bg-gray-100 transition-colors ${
                  lesson.isLocked ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <div className="w-5 shrink-0">
                  {lesson.isLocked ? (
                    <Lock size={14} className="text-gray-400" />
                  ) : (
                    getLessonIcon(lesson.type)
                  )}
                </div>
                <span className="text-sm text-gray-800 flex-1 truncate">{lesson.title}</span>
                <div className="flex items-center gap-2 shrink-0">
                  {lesson.allowPreview && !isEnrolled && (
                    <Badge variant="outline" className="text-xs bg-gray-100 text-gray-600 border-gray-200">Preview</Badge>
                  )}
                  <span className="text-xs text-gray-400 w-10 text-right">{formatDuration(lesson.duration)}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </AccordionContent>
    </AccordionItem>
  )
}

// ─── Payment Dialog ─────────────────────────────────────────────────────────
function PaymentDialog({
  open,
  onOpenChange,
  course,
  enrolling,
  onWalletPay,
  onCardPay,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: Course
  enrolling: boolean
  onWalletPay: () => void
  onCardPay: () => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl p-0 overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-6 text-white">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-white">Complete Enrollment</DialogTitle>
            <DialogDescription className="text-blue-100 mt-1">
              Choose your preferred payment method
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="p-6 space-y-4">
          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-2">
            <h4 className="font-semibold text-gray-900 truncate">{course.title}</h4>
            <div className="flex justify-between items-center pt-2 border-t border-gray-200">
              <span className="text-gray-600">Total</span>
              <span className="text-2xl font-bold text-blue-700">{formatPrice(course.price)}</span>
            </div>
          </div>

          {/* Payment methods */}
          <Button onClick={onWalletPay} disabled={enrolling} className="w-full bg-green-600 hover:bg-green-700 h-12 text-base" size="lg">
            {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Wallet className="h-5 w-5 mr-2" />}
            Pay with Wallet
          </Button>

          <Button onClick={onCardPay} disabled={enrolling} className="w-full bg-blue-600 hover:bg-blue-700 h-12 text-base" size="lg">
            {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Shield className="h-5 w-5 mr-2" />}
            Pay with Card / Bank
          </Button>

          <p className="text-xs text-gray-500 text-center pt-2">
            🔒 Secure payment powered by Paystack
          </p>
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ─── Video Preview Modal ────────────────────────────────────────────────────
function VideoPreviewModal({
  open,
  onClose,
  videoUrl,
  title,
}: {
  open: boolean
  onClose: () => void
  videoUrl?: string
  title: string
}) {
  if (!open) return null

  const getYouTubeId = (url: string) => {
    const match = url.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/)
    return match?.[1] || null
  }

  const videoId = videoUrl ? getYouTubeId(videoUrl) : null

  return (
    <div className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center" onClick={onClose}>
      <button onClick={onClose} className="absolute top-4 right-4 text-white hover:text-gray-300 z-10">
        <X size={32} />
      </button>
      <div className="w-full max-w-4xl mx-4" onClick={(e) => e.stopPropagation()}>
        <div className="bg-gray-900 rounded-xl p-4 mb-4">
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
              <p className="text-gray-400">No preview available</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────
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
  const [showFullDescription, setShowFullDescription] = useState(false)

  const heroRef = useRef<HTMLDivElement>(null)

  // ── Intersection Observer for sticky nav ──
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

  // ── Fetch course data ──
  const fetchCourse = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError(null)
    try {
      let courseData: Course
      let modulesData: CourseModule[] = []
      let enrollmentData: Enrollment | null = null

      // Try org-scoped first, fallback to public
      if (activeOrg?.id) {
        try {
          courseData = await coursesService.getBySlug(activeOrg.id, slug)
        } catch {
          courseData = await coursesService.getPublicCourseBySlug(slug)
        }
        try {
          modulesData = await modulesService.getCourseModules(courseData.id, activeOrg.id)
        } catch {
          modulesData = await modulesService.getPublicCourseModules(courseData.id)
        }
      } else {
        courseData = await coursesService.getPublicCourseBySlug(slug)
        modulesData = await modulesService.getPublicCourseModules(courseData.id)
      }

      // Check enrollment
      if (user) {
        try {
          const enrollments = await enrollmentsService.getMyGlobalEnrollments()
          enrollmentData = enrollments.find((e: any) => e.courseId === courseData.id) || null
        } catch {}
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

  // ── Enrollment handlers ──
  const handleFreeEnroll = async () => {
    if (!course || !user) {
      toast({ title: 'Please login', description: 'Sign in to enroll in courses' })
      const currentPath =
  window.location.pathname + window.location.search

router.push(
  `/login?redirect=${encodeURIComponent(currentPath)}`
)
      return
    }
    setEnrolling(true)
    try {
      const result = await coursesService.enrollInPublicCourse(course.id)
      setEnrollment(result as any)
      toast({ title: 'Enrolled! 🎉', description: 'Start learning now!' })
    } catch (err: any) {
      toast({ title: 'Enrollment failed', description: err.message, variant: 'destructive' })
    } finally {
      setEnrolling(false)
    }
  }

  const handleWalletPay = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const result = await enrollmentsService.enrollWithWallet(course.id)
      setEnrollment(result)
      toast({ title: 'Payment successful! 🎉', description: 'You are now enrolled' })
      setShowPayment(false)
    } catch (err: any) {
      toast({ title: 'Payment failed', description: err.message, variant: 'destructive' })
    } finally {
      setEnrolling(false)
    }
  }

  const handleCardPay = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const { authorizationUrl } = await enrollmentsService.initializeCoursePayment(course.id)
      window.location.href = authorizationUrl
    } catch (err: any) {
      toast({ title: 'Payment failed', description: err.message, variant: 'destructive' })
      setEnrolling(false)
    }
  }

  // ── Derived state ──
  const isEnrolled = enrollment?.status === 'ACTIVE' || enrollment?.status === 'COMPLETED'
  const isFree = !course?.price || course.price === 0
  const totalLessons = modules.reduce((s, m) => s + (m.lessonCount || 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration || 0), 0)
  const descriptionLength = course?.description?.length || 0
  const shouldTruncateDescription = descriptionLength > 500

  // ── Loading state ──
  if (loading) {
    return (
      <div className="min-h-screen bg-white">
        <div className="h-14 bg-white border-b" />
        <div className="bg-gray-900 px-6 py-16">
          <div className="max-w-7xl mx-auto space-y-4">
            <Skeleton className="h-5 w-32 bg-gray-700" />
            <Skeleton className="h-12 w-3/4 bg-gray-700" />
            <Skeleton className="h-6 w-1/2 bg-gray-700" />
            <div className="flex gap-4">
              <Skeleton className="h-5 w-20 bg-gray-700" />
              <Skeleton className="h-5 w-24 bg-gray-700" />
            </div>
          </div>
        </div>
        <div className="max-w-7xl mx-auto px-4 py-10">
          <div className="grid lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-4">
              <Skeleton className="h-48 rounded-2xl" />
              <Skeleton className="h-64 rounded-2xl" />
            </div>
            <Skeleton className="h-[400px] rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  // ── Error state ──
  if (error || !course) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <div className="text-center max-w-md">
          <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="h-8 w-8 text-red-500" />
          </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Course Not Found</h2>
          <p className="text-gray-500 mb-6">{error || 'The course you are looking for does not exist.'}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => setRetryCount(c => c + 1)} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" /> Try Again
            </Button>
            <Link href="/courses"><Button>Browse Courses</Button></Link>
          </div>
        </div>
      </div>
    )
  }

  const getYouTubeThumbnail = (url?: string) => {
    if (!url) return course.thumbnail
    const match = url.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/)
    return match ? `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg` : course.thumbnail
  }

  const thumbnailUrl = getYouTubeThumbnail(course.videoPreviewUrl)

  return (
    <div className="min-h-screen bg-white">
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

      {/* ── Hero Section ── */}
      <div ref={heroRef} className="relative bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
          <div className="lg:max-w-[60%]">
            {/* Breadcrumb */}
            <nav className="flex items-center gap-2 text-sm mb-6 text-gray-400">
              <Link href="/" className="hover:text-white transition-colors">Home</Link>
              <ChevronRight size={14} />
              <Link href="/courses" className="hover:text-white transition-colors">Courses</Link>
              {course.categories?.[0] && (
                <>
                  <ChevronRight size={14} />
                  <Link href={`/categories/${course.categories[0].slug || course.categories[0].name}`} className="hover:text-white transition-colors">
                    {course.categories[0].name}
                  </Link>
                </>
              )}
            </nav>

            {/* Title */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold leading-tight mb-3">
              {course.title}
            </h1>

            {/* Tagline / Subtitle */}
            {course.subtitle && (
              <p className="text-lg text-gray-300 mb-4">{course.subtitle}</p>
            )}

            {/* Rating + Stats */}
            <div className="flex flex-wrap items-center gap-4 mb-5">
              {course.averageRating && course.averageRating > 0 && (
                <StarRating rating={course.averageRating} size={18} showCount count={course.totalReviews} />
              )}
              <span className="text-gray-400">|</span>
              <div className="flex items-center gap-1.5 text-gray-300">
                <Users size={16} />
                <span className="font-semibold text-white">{course.currentEnrollments?.toLocaleString()}</span>
                <span>students enrolled</span>
              </div>
            </div>

            {/* Instructor */}
            <div className="flex items-center gap-3 mb-4">
              <div className="flex -space-x-2">
                {(course.instructors || []).slice(0, 3).map((inst, i) => (
                  <div key={inst.id} className="h-10 w-10 rounded-full border-2 border-gray-800 bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center text-white text-xs font-bold ring-2 ring-gray-800">
                    {inst.user?.firstName?.[0] || '?'}
                  </div>
                ))}
              </div>
              <div>
                <p className="text-sm text-gray-400">Created by</p>
                <p className="text-white font-semibold text-sm">
                  {(course.instructors || []).map(i => i.user?.firstName || 'Instructor').join(', ')}
                </p>
              </div>
            </div>

            {/* Meta row */}
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-400">
              <span className="flex items-center gap-1">
                <Calendar size={14} />
                Updated {new Date(course.updatedAt).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
              </span>
              {course.language && (
                <span className="flex items-center gap-1">
                  <Globe size={14} />
                  {course.language.toUpperCase()}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Main Content ── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start">
          
          {/* Left - Content */}
          <div className="flex-1 pt-8 pb-16 space-y-8 lg:pr-8">
            
            {/* Mobile: Enroll Card */}
            <div className="lg:hidden">
              <MobileEnrollCard
                course={course}
                isEnrolled={isEnrolled}
                enrolling={enrolling}
                isFree={isFree}
                onEnroll={handleFreeEnroll}
                onPayNow={() => setShowPayment(true)}
                totalLessons={totalLessons}
                totalDuration={totalDuration}
                progress={enrollment?.progress}
                onPreviewClick={() => course.videoPreviewUrl && setShowVideo(true)}
              />
            </div>

            {/* What you'll learn */}
            {course.learningObjectives && course.learningObjectives.length > 0 && (
              <section className="border border-gray-200 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Target size={20} className="text-blue-600" />
                  What you'll learn
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  {course.learningObjectives.map((obj, i) => (
                    <div key={i} className="flex items-start gap-2">
                      <CheckCircle size={16} className="text-green-500 mt-0.5 shrink-0" />
                      <span className="text-sm text-gray-700">{String(obj)}</span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Requirements */}
            {course.requirements && course.requirements.length > 0 && (
              <section className="border border-gray-200 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Requirements</h2>
                <ul className="space-y-2">
                  {course.requirements.map((req, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-gray-700">
                      <div className="h-1.5 w-1.5 rounded-full bg-blue-500 mt-2 shrink-0" />
                      {String(req)}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Description */}
            {course.description && (
              <section className="border border-gray-200 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Description</h2>
                <div className={`text-gray-700 text-sm leading-relaxed whitespace-pre-line ${!showFullDescription && shouldTruncateDescription ? 'line-clamp-6' : ''}`}>
                  {course.description}
                </div>
                {shouldTruncateDescription && (
                  <button
                    onClick={() => setShowFullDescription(!showFullDescription)}
                    className="text-blue-600 font-semibold text-sm mt-2 hover:text-blue-700 flex items-center gap-1"
                  >
                    {showFullDescription ? (
                      <>Show Less <ChevronUp size={14} /></>
                    ) : (
                      <>Show More <ChevronDown size={14} /></>
                    )}
                  </button>
                )}
              </section>
            )}

            {/* Curriculum */}
            <section className="border border-gray-200 rounded-2xl overflow-hidden">
              <div className="p-6 border-b border-gray-100">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <BookOpen size={20} className="text-blue-600" />
                  Course Curriculum
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  {modules.length} sections • {totalLessons} lessons • {formatDuration(totalDuration)} total
                </p>
              </div>
              {modules.length > 0 ? (
                <Accordion type="multiple" className="divide-y-0">
                  {modules.map((mod, i) => (
                    <ModuleAccordionItem
                      key={mod.id}
                      module={mod}
                      courseId={course.id}
                      isEnrolled={isEnrolled}
                      index={i}
                    />
                  ))}
                </Accordion>
              ) : (
                <div className="p-12 text-center text-gray-400">
                  <BookOpen size={48} className="mx-auto mb-3 text-gray-300" />
                  <p>Curriculum coming soon</p>
                </div>
              )}
            </section>

            {/* Instructor */}
            {course.instructors && course.instructors.length > 0 && (
              <section className="border border-gray-200 rounded-2xl p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Instructor</h2>
                {course.instructors.map((inst) => (
                  <div key={inst.id} className="flex items-start gap-4">
                    <div className="h-16 w-16 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white font-bold text-xl shrink-0">
                      {inst.user?.firstName?.[0] || '?'}
                    </div>
                    <div>
                      <Link href={`/instructor/${inst.userId}`}>
                        <h3 className="font-bold text-blue-600 hover:text-blue-700">
                          {inst.user?.firstName} {inst.user?.lastName || ''}
                        </h3>
                      </Link>
                      <p className="text-sm text-gray-500">{inst.roleName || 'Instructor'}</p>
                      <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                        Experienced instructor passionate about teaching and helping students succeed in their learning journey.
                      </p>
                    </div>
                  </div>
                ))}
              </section>
            )}
          </div>

          {/* Right - Desktop Sidebar */}
          <div className="hidden lg:block w-[380px] shrink-0 -mt-60 sticky top-20">
            <DesktopEnrollCard
              course={course}
              isEnrolled={isEnrolled}
              enrolling={enrolling}
              isFree={isFree}
              onEnroll={handleFreeEnroll}
              onPayNow={() => setShowPayment(true)}
              totalLessons={totalLessons}
              totalDuration={totalDuration}
              progress={enrollment?.progress}
              onPreviewClick={() => course.videoPreviewUrl && setShowVideo(true)}
            />
          </div>
        </div>
      </div>

      {/* Mobile Fixed Bottom CTA */}
      {!isEnrolled && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-2xl z-40">
          <div className="flex items-center gap-3">
            <div>
              <p className="text-2xl font-bold text-gray-900">{formatPrice(course.price)}</p>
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
      <VideoPreviewModal
        open={showVideo}
        onClose={() => setShowVideo(false)}
        videoUrl={course.videoPreviewUrl}
        title={course.title}
      />
    </div>
  )
}

// ─── Desktop Enroll Card ────────────────────────────────────────────────────
function DesktopEnrollCard({
  course, isEnrolled, enrolling, isFree, onEnroll, onPayNow,
  totalLessons, totalDuration, progress, onPreviewClick,
}: any) {
  const thumbnailUrl = course.thumbnail || '/placeholder-course.jpg'
  const videoThumb = course.videoPreviewUrl
    ? (() => {
        const match = course.videoPreviewUrl.match(/(?:youtu\.be\/|v\/|embed\/|watch\?v=)([^#&?]{11})/)
        return match ? `https://img.youtube.com/vi/${match[1]}/maxresdefault.jpg` : thumbnailUrl
      })()
    : thumbnailUrl

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-xl shadow-gray-200/50">
      {/* Thumbnail */}
      <div className="relative h-52 cursor-pointer group" onClick={onPreviewClick}>
        <img src={videoThumb} alt={course.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
        <div className="absolute inset-0 bg-black/30 group-hover:bg-black/40 transition-colors flex items-center justify-center">
          <div className="h-16 w-16 rounded-full bg-white/90 flex items-center justify-center group-hover:scale-110 transition-transform shadow-lg">
            <Play size={28} className="text-gray-900 fill-gray-900 ml-1" />
          </div>
        </div>
        {course.videoPreviewUrl && (
          <span className="absolute bottom-3 left-3 bg-black/60 text-white text-xs px-3 py-1 rounded-full backdrop-blur-sm">Preview this course</span>
        )}
      </div>

      <div className="p-6 space-y-4">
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
            {progress !== undefined && (
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-500">Progress</span>
                  <span className="font-semibold text-blue-600">{Math.round(progress)}%</span>
                </div>
                <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
                </div>
              </div>
            )}
            <Link href={`/dashboard/elearning/${course.slug}/overview`}>
              <Button className="w-full bg-blue-600 hover:bg-blue-700">
                <Play size={16} className="mr-2 fill-white" />
                {progress > 0 ? 'Continue Learning' : 'Start Course'}
              </Button>
            </Link>
          </div>
        ) : (
          <Button
            onClick={isFree ? onEnroll : onPayNow}
            disabled={enrolling}
            className="w-full h-12 text-base font-semibold bg-blue-600 hover:bg-blue-700"
          >
            {enrolling ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <ShoppingCart size={18} className="mr-2" />}
            {isFree ? 'Enroll for Free' : `Enroll Now · ${formatPrice(course.price)}`}
          </Button>
        )}

        {/* Course includes */}
        <div className="border-t border-gray-100 pt-4 space-y-2.5">
          <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">This course includes:</h4>
          {totalLessons > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <BookOpen size={15} className="text-blue-500" /> {totalLessons} on-demand lessons
            </div>
          )}
          {totalDuration > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Clock size={15} className="text-blue-500" /> {formatDuration(totalDuration)} of content
            </div>
          )}
          <div className="flex items-center gap-2 text-sm text-gray-700">
            {course.accessDuration ? <Lock size={15} className="text-blue-500" /> : <Infinity size={15} className="text-blue-500" />}
            {course.accessDuration ? `${course.accessDuration} days access` : 'Full lifetime access'}
          </div>
          {course.hasCertificate && (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Award size={15} className="text-amber-500" /> Certificate of completion
            </div>
          )}
          {course.hasDownloadables && (
            <div className="flex items-center gap-2 text-sm text-gray-700">
              <Download size={15} className="text-blue-500" /> Downloadable resources
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ─── Mobile Enroll Card ─────────────────────────────────────────────────────
function MobileEnrollCard(props: any) {
  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-2xl font-bold text-gray-900">{formatPrice(props.course.price)}</span>
        {props.isEnrolled ? (
          <Badge className="bg-green-100 text-green-700 border-green-200">Enrolled</Badge>
        ) : null}
      </div>

      {props.isEnrolled ? (
        <div className="space-y-2">
          {props.progress !== undefined && (
            <div>
              <div className="flex justify-between text-xs mb-1">
                <span>Progress</span>
                <span className="font-semibold text-blue-600">{Math.round(props.progress)}%</span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full">
                <div className="h-full bg-blue-600 rounded-full" style={{ width: `${props.progress}%` }} />
              </div>
            </div>
          )}
          <Link href={`/dashboard/elearning/${props.course.slug}/overview`}>
            <Button className="w-full bg-blue-600">Go to Course</Button>
          </Link>
        </div>
      ) : (
        <Button
          onClick={props.isFree ? props.onEnroll : props.onPayNow}
          disabled={props.enrolling}
          className="w-full bg-blue-600 hover:bg-blue-700"
        >
          {props.enrolling ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
          {props.isFree ? 'Enroll for Free' : `Enroll · ${formatPrice(props.course.price)}`}
        </Button>
      )}

      <div className="grid grid-cols-2 gap-2 text-sm text-gray-600 pt-2 border-t">
        <span className="flex items-center gap-1"><BookOpen size={14} />{props.totalLessons} lessons</span>
        <span className="flex items-center gap-1"><Clock size={14} />{formatDuration(props.totalDuration)}</span>
        {props.course.hasCertificate && <span className="flex items-center gap-1"><Award size={14} />Certificate</span>}
        <span className="flex items-center gap-1"><Infinity size={14} />Lifetime access</span>
      </div>
    </div>
  )
}
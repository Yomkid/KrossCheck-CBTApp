'use client'

import { useState, useEffect, useRef } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { enrollmentsService, Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, RefreshCw, Star, Users, Clock, BookOpen } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import { CourseNavBar } from './components/CourseNavBar'
import { CourseEnrollCard } from './components/CourseEnrollCard'
import { CourseBody } from './components/CourseBody'
import { CourseEnrollConfirmDialog } from './components/CourseEnrollConfirmDialog'

export default function PublicCourseDetailPage() {
  const { slug } = useParams<{ slug: string }>()
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<CourseModule[]>([])
  const [myEnrollment, setMyEnrollment] = useState<Enrollment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [stickyCtaVisible, setStickyCtaVisible] = useState(false)
  const cardRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = cardRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => setStickyCtaVisible(!entry.isIntersecting),
      { threshold: 0, rootMargin: '0px 0px 80px 0px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [loading])

  const fetchData = async () => {
    if (!slug) return
    setLoading(true)
    setError(null)
    try {
      let courseData: Course | null = null
      let modulesData: CourseModule[] = []
      let enrollmentData: Enrollment | null = null
      let realCourseId: string | null = null

      if (activeOrg?.id) {
        // User has an organization
        try {
          courseData = await coursesService.getBySlug(activeOrg.id, slug)
        } catch (err: any) {
          if (err.response?.status === 404 || err.response?.status === 403) {
            courseData = await coursesService.getPublicCourseBySlug(slug)
          } else {
            throw err
          }
        }
        realCourseId = courseData!.id
        modulesData = await modulesService.safeGetCourseModules(realCourseId, activeOrg.id)
        const myEnrollments = await enrollmentsService.getMyEnrollments(activeOrg.id)
        enrollmentData = (Array.isArray(myEnrollments) ? myEnrollments : [])
          .find((e: Enrollment) => e.courseId === realCourseId) ?? null
      } else {
        // No organization – public only
        courseData = await coursesService.getPublicCourseBySlug(slug)
        realCourseId = courseData.id
        modulesData = await modulesService.getPublicCourseModules(realCourseId)
        if (courseData.isEnrolled) {
          enrollmentData = { status: courseData.enrollmentStatus } as Enrollment
        }
      }

      setCourse(courseData)
      setModules(Array.isArray(modulesData) ? modulesData : [])
      setMyEnrollment(enrollmentData)
    } catch (err: any) {
      console.error('Fetch error:', err)
      setError(err.response?.data?.message || err.message || 'Failed to load course')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, slug, retryCount])

  // ── Enrollment handlers ──────────────────────────────────────
  const handleEnroll = async () => {
    if (!course) return
    if (!user) {
      toast({ title: 'Please login', description: 'You need to be logged in to enroll.', variant: 'destructive' })
      return
    }

    // Free course
    if (!course.price || course.price === 0) {
      setEnrolling(true)
      try {
        const enrollment = await coursesService.enrollInPublicCourse(course.id)
        setMyEnrollment(enrollment as Enrollment)
        toast({ title: 'Enrolled!', description: `You're now enrolled in "${course.title}".` })
        fetchData()
      } catch (err: any) {
        toast({ title: 'Enrollment failed', description: err.message, variant: 'destructive' })
      } finally {
        setEnrolling(false)
      }
      return
    }

    // Paid course – open payment method dialog
    setConfirmOpen(true)
  }

  const handleWalletPayment = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const enrollment = await enrollmentsService.enrollWithWallet(course.id)
      setMyEnrollment(enrollment)
      toast({ title: 'Success!', description: `Enrolled in "${course.title}" using wallet.` })
      fetchData()
    } catch (err: any) {
      toast({ title: 'Payment failed', description: err.message, variant: 'destructive' })
    } finally {
      setEnrolling(false)
      setConfirmOpen(false)
    }
  }

  const handlePaystackPayment = async () => {
    if (!course) return
    setEnrolling(true)
    try {
      const { authorizationUrl } = await enrollmentsService.initializeCoursePayment(course.id)
      window.location.href = authorizationUrl
    } catch (err: any) {
      toast({ title: 'Payment initialization failed', description: err.message, variant: 'destructive' })
      setEnrolling(false)
      setConfirmOpen(false)
    }
  }

  // ── Derived state ────────────────────────────────────────────
  const enrollmentStatus = myEnrollment?.status
  const isEnrolled = enrollmentStatus === EnrollmentStatus.ACTIVE || enrollmentStatus === EnrollmentStatus.COMPLETED
  const isCancelled = enrollmentStatus === EnrollmentStatus.CANCELLED
  const isFree = !course?.price || course.price === 0
  const displayPrice = isFree ? 'Free' : `₦${course?.price?.toLocaleString()}`

  const totalLessons = modules.reduce((s, m) => s + (m.lessonCount ?? 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration ?? 0), 0)

  if (loading) return <LoadingSkeleton />
  if (error || !course) return <ErrorState error={error} onRetry={() => setRetryCount(c => c + 1)} />

  const enrollCardProps = {
    course,
    myEnrollment,
    isEnrolled,
    isCancelled,
    enrolling,
    totalLessons,
    totalDuration,
    onEnrollFree: handleEnroll,
    onOpenConfirm: () => setConfirmOpen(true),
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        body { font-family: 'Inter', sans-serif; }
      `}</style>

      <div className="min-h-screen bg-gray-50">
        <CourseNavBar
          course={course}
          isEnrolled={isEnrolled}
          enrolling={enrolling}
          isFree={isFree}
          showCta={stickyCtaVisible}
          onEnrollFree={handleEnroll}
          onOpenConfirm={() => setConfirmOpen(true)}
        />

        {/* Mobile Sticky Enroll Button – only show for logged‑in users */}
        {!isEnrolled && !isCancelled && user && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-lg z-50 animate-in slide-in-from-bottom-full duration-300">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-2xl font-bold text-gray-900">{displayPrice}</div>
                {!isFree && course.price && (
                  <div className="text-xs text-gray-500 line-through">
                    ₦{(course.price * 1.5).toLocaleString()}
                  </div>
                )}
              </div>
              <button
                onClick={isFree ? handleEnroll : () => setConfirmOpen(true)}
                disabled={enrolling}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-6 rounded-xl transition-all transform active:scale-95 shadow-lg"
              >
                {enrolling ? 'Enrolling...' : isFree ? 'Enroll Now - Free' : `Enroll Now - ${displayPrice}`}
              </button>
            </div>
          </div>
        )}


        {/* Hero Section */}
        <div className="relative bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 overflow-hidden">
          <div className="absolute inset-0 opacity-10">
            <div className="absolute inset-0" style={{
              backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 1px)',
              backgroundSize: '40px 40px'
            }} />
          </div>

          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
            <div className="lg:max-w-[60%]">
              {/* Breadcrumb */}
              <nav className="flex items-center gap-2 text-sm mb-6">
                <Link href={activeOrg?.id ? "/dashboard/elearning/courses" : "/dashboard/elearning/courses"} className="text-gray-400 hover:text-white transition-colors">
                  {activeOrg?.id ? 'Courses' : 'Marketplace'}
                </Link>
                {course.categories && course.categories.length > 0 && (
                  <>
                    <span className="text-gray-600">/</span>
                    <span className="text-gray-300">{course.categories[0].name}</span>
                  </>
                )}
              </nav>

              {/* Featured badge */}
              {course.isFeatured && (
                <div className="inline-flex items-center gap-2 bg-amber-500/10 backdrop-blur-sm border border-amber-500/20 rounded-full px-3 py-1 mb-4">
                  <span className="text-amber-400 text-sm">⭐</span>
                  <span className="text-amber-400 text-xs font-semibold">BESTSELLER</span>
                </div>
              )}

              {/* Title */}
              <h1 className="text-xl sm:text-xl lg:text-3xl font-bold text-white leading-tight mb-4 tracking-tight">
                {course.title}
              </h1>

              {/* Subtitle */}
              {course.subtitle && (
                <p className="text-gray-300 text-base mb-6">
                  {course.subtitle}
                </p>
              )}

              {/* Stats row */}
              <div className="flex flex-wrap items-center gap-5 mb-6">
                {course.averageRating && course.averageRating > 0 && (
                  <div className="flex items-center gap-2">
                    <span className="text-amber-400 font-bold text-lg">{course.averageRating.toFixed(1)}</span>
                    <div className="flex">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} className={`h-4 w-4 ${i < Math.floor(course.averageRating!) ? 'text-amber-400 fill-amber-400' : 'text-gray-500'}`} />
                      ))}
                    </div>
                    <span className="text-gray-400 text-sm">
                      ({course.totalReviews?.toLocaleString()} ratings)
                    </span>
                  </div>
                )}
                <div className="flex items-center gap-2 text-gray-400 text-sm">
                  <Users className="h-4 w-4" />
                  <span>{course.currentEnrollments?.toLocaleString()} students</span>
                </div>
                {totalLessons > 0 && (
                  <div className="flex items-center gap-2 text-gray-400 text-sm">
                    <BookOpen className="h-4 w-4" />
                    <span>{totalLessons} lessons</span>
                  </div>
                )}
              </div>

              {/* Instructors */}
              {(course.instructors?.length ?? 0) > 0 && (
                <div className="flex items-center gap-4 flex-wrap">
                  <span className="text-gray-400 text-sm">Created by</span>
                  {course.instructors.map((inst, idx) => (
                    <div key={inst.id} className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-gradient-to-br from-blue-500 to-blue-700 flex items-center justify-center text-white text-xs font-bold">
                        {inst.user?.firstName?.[0] ?? inst.user?.email?.[0]?.toUpperCase() ?? '?'}
                      </div>
                      <span className="text-gray-300 text-sm font-medium">
                        {inst.user?.firstName
                          ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                          : inst.user?.email?.split('@')[0]}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-gray-700 to-transparent" />
        </div>

        {/* Course Body Content with Sidebar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16 lg:pb-24">
          <div className="flex flex-col lg:flex-row gap-8 items-start relative">
            {/* Left Column - Content */}
            <div className="flex-1 pt-8 space-y-8">
              <div className="lg:hidden">
                <CourseEnrollCard {...enrollCardProps} />
              </div>
              <CourseBody
                course={course}
                modules={modules}
                isEnrolled={isEnrolled}
                totalLessons={totalLessons}
                totalDuration={totalDuration}
              />
            </div>

            {/* Right Column - Sticky Sidebar */}
            <div ref={cardRef} className="hidden lg:block w-[350px] shrink-0 -mt-80">
              <div className="sticky top-[76px]">
                <CourseEnrollCard {...enrollCardProps} />
              </div>
            </div>
          </div>
        </div>

        {/* Single dialog – with payment method props */}
        <CourseEnrollConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          course={course}
          enrolling={enrolling}
          onWalletPay={handleWalletPayment}
          onPaystackPay={handlePaystackPayment}
        />
      </div>
    </>
  )
}

// Loading Skeleton Component
function LoadingSkeleton() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="h-14 bg-white border-b border-gray-200" />
      <div className="bg-gradient-to-r from-gray-900 to-gray-800 px-6 py-12">
        <div className="max-w-7xl mx-auto">
          <Skeleton className="h-4 w-32 mb-6 bg-gray-700" />
          <Skeleton className="h-10 w-2/3 mb-4 bg-gray-700" />
          <Skeleton className="h-6 w-1/2 mb-6 bg-gray-700" />
          <div className="flex gap-4">
            <Skeleton className="h-4 w-24 bg-gray-700" />
            <Skeleton className="h-4 w-32 bg-gray-700" />
            <Skeleton className="h-4 w-28 bg-gray-700" />
          </div>
        </div>
      </div>
      <div className="max-w-7xl mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-5">
          <Skeleton className="h-48 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
        <Skeleton className="h-[500px] rounded-2xl" />
      </div>
    </div>
  )
}

// Error State Component
function ErrorState({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
        <div className="h-16 w-16 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="h-8 w-8 text-red-500" />
        </div>
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Unable to Load Course</h3>
        <p className="text-sm text-gray-500 mb-6">{error ?? 'Course not found'}</p>
        <div className="flex gap-3 justify-center">
          <button
            onClick={onRetry}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" /> Try Again
          </button>
          <Link href="/dashboard/elearning/courses">
            <button className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-colors">
              Back to Courses
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
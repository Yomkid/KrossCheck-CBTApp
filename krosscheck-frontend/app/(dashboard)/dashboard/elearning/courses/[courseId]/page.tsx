'use client'

/**
 * Modern Course Detail Page - Udemy Style
 * Works for:
 * - Users with organization (can see org courses + public courses)
 * - Users without organization (only public courses)
 */

import { useState, useEffect, useRef } from 'react'
import { useParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course } from '@/lib/services/courses.service'
import { enrollmentsService, Enrollment, EnrollmentStatus, EnrollmentSource } from '@/lib/services/enrollments.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { Skeleton } from '@/components/ui/skeleton'
import { AlertCircle, RefreshCw, ArrowLeft, Play, ChevronRight, Star, Users, Clock, BookOpen, Award, Download, MessageCircle, HelpCircle, Globe } from 'lucide-react'
import Link from 'next/link'
import { useToast } from '@/components/ui/use-toast'
import { CourseNavBar } from './components/CourseNavBar'
import { CourseEnrollCard } from './components/CourseEnrollCard'
import { CourseBody } from './components/CourseBody'
import { CourseEnrollConfirmDialog } from './components/CourseEnrollConfirmDialog'

export default function PublicCourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg } = useAuth()
  const { toast } = useToast()

  const [course, setCourse] = useState<Course | null>(null)
  const [modules, setModules] = useState<CourseModule[]>([])
  const [myEnrollment, setMyEnrollment] = useState<Enrollment | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [enrolling, setEnrolling] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [retryCount, setRetryCount] = useState(0)
  const [showPreviewModal, setShowPreviewModal] = useState(false)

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

  // In your fetchData function, replace the modules fetching section:

  const fetchData = async () => {
    if (!courseId) return
    setLoading(true)
    setError(null)
    try {
      let courseData: Course | null = null
      let modulesData: CourseModule[] = []
      let enrollmentData: Enrollment | null = null

      if (activeOrg?.id) {
        // USER HAS ORGANIZATION
        try {
          courseData = await coursesService.getOne(courseId, activeOrg.id)
        } catch (err: any) {
          if (err.response?.status === 404 || err.response?.status === 403) {
            courseData = await coursesService.getPublicCourse(courseId)
          } else {
            throw err
          }
        }

        // Fetch modules using safe method
        modulesData = await modulesService.safeGetCourseModules(courseId, activeOrg.id)

        // Get user's enrollments
        const myEnrollments = await enrollmentsService.getMyEnrollments(activeOrg.id)
        enrollmentData = (Array.isArray(myEnrollments) ? myEnrollments : [])
          .find((e: Enrollment) => e.courseId === courseId) ?? null

      } else {
        // USER HAS NO ORGANIZATION - Only public route
        courseData = await coursesService.getPublicCourse(courseId)
        modulesData = await modulesService.getPublicCourseModules(courseId)
        enrollmentData = null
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

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, retryCount])

  const handleEnroll = async () => {
    if (!course) return

    // Users without organization cannot enroll
    if (!activeOrg?.id) {
      toast({
        title: 'Cannot enroll',
        description: 'Please join an organization to enroll in courses.',
        variant: 'destructive',
      })
      return
    }

    setEnrolling(true)
    try {
      const enrollment = await enrollmentsService.enroll(activeOrg.id, {
        courseId: course.id,
        source: EnrollmentSource.DIRECT,
      })
      setMyEnrollment(enrollment)
      setConfirmOpen(false)
      toast({
        title: 'Successfully enrolled!',
        description: `You're now enrolled in "${course.title}".`,
      })
      fetchData()
    } catch (err: any) {
      toast({
        title: 'Enrollment failed',
        description: err.response?.data?.message || err.message,
        variant: 'destructive',
      })
    } finally {
      setEnrolling(false)
    }
  }

  const enrollmentStatus = myEnrollment?.status
  const isEnrolled = enrollmentStatus === EnrollmentStatus.ACTIVE || enrollmentStatus === EnrollmentStatus.COMPLETED
  const isCancelled = enrollmentStatus === EnrollmentStatus.CANCELLED
  const isFree = !course?.price || course.price === 0
  const displayPrice = isFree ? 'Free' : `₦${course?.price?.toLocaleString()}`

  const totalLessons = modules.reduce((s, m) => s + (m.lessonCount ?? 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration ?? 0), 0)

  if (loading) {
    return <LoadingSkeleton />
  }

  if (error || !course) {
    return (
      <ErrorState error={error} onRetry={() => setRetryCount(c => c + 1)} />
    )
  }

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
    onPreviewClick: () => setShowPreviewModal(true),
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

        {/* Mobile Sticky Enroll Button */}
        {!isEnrolled && !isCancelled && activeOrg?.id && (
          <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-4 shadow-lg z-50 animate-in slide-in-from-bottom-full duration-300">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-2xl font-bold text-gray-900">{displayPrice}</div>
                {!isFree && (
                  <div className="text-xs text-gray-500 line-through">
                    ₦{(course.price * 1.5)?.toLocaleString()}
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

        <CourseEnrollConfirmDialog
          open={confirmOpen}
          onOpenChange={setConfirmOpen}
          course={course}
          enrolling={enrolling}
          onConfirm={handleEnroll}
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
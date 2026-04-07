'use client'

/**
 * Modern Course Detail Page - Udemy Style
 * Features:
 * - Video preview modal
 * - Sticky sidebar with preview thumbnail
 * - Modern gradient design
 * - Responsive layout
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
import { CourseHero } from './components/CourseHero'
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
      { threshold: 0 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [loading])

  const fetchData = async () => {
    if (!activeOrg?.id || !courseId) return
    setLoading(true)
    setError(null)
    try {
      const [courseData, modulesData, myEnrollments] = await Promise.all([
        coursesService.getOne(courseId, activeOrg.id),
        modulesService.getCourseModules(courseId, activeOrg.id),
        enrollmentsService.getMyEnrollments(activeOrg.id),
      ])
      setCourse(courseData)
      setModules(Array.isArray(modulesData) ? modulesData : [])
      const existing = (Array.isArray(myEnrollments) ? myEnrollments : [])
        .find((e: Enrollment) => e.courseId === courseId)
      setMyEnrollment(existing ?? null)
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Failed to load course')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [activeOrg?.id, courseId, retryCount])

  const handleEnroll = async () => {
    if (!activeOrg?.id || !course) return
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

        <CourseHero
          course={course}
          totalLessons={totalLessons}
          totalDuration={totalDuration}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-16">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
            {/* Left Column */}
            <div className="lg:col-span-2 pt-8 space-y-8">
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
            <div ref={cardRef} className="hidden lg:block self-start -mt-52">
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
          <Link href="/dashboard/e-learning/courses">
            <button className="px-4 py-2 rounded-xl border border-gray-200 text-gray-600 text-sm font-semibold hover:bg-gray-50 transition-colors">
              Back to Courses
            </button>
          </Link>
        </div>
      </div>
    </div>
  )
}
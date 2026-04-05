'use client'

import { useState, useEffect } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'
import { coursesService, Course, CourseLevel } from '@/lib/services/courses.service'
import { enrollmentsService, Enrollment, EnrollmentStatus, EnrollmentSource } from '@/lib/services/enrollments.service'
import { modulesService, CourseModule } from '@/lib/services/modules.service'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import {
  ArrowLeft, BookOpen, Clock, Users, Star, CheckCircle,
  Lock, Play, RefreshCw, AlertCircle, ChevronDown,
  ChevronUp, Award, Loader2, ExternalLink,
} from 'lucide-react'
import { useToast } from '@/components/ui/use-toast'
import Link from 'next/link'

// ── Helpers ────────────────────────────────────────────────────────────────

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

function getLevelBadge(level?: CourseLevel) {
  if (!level) return null
  const map: Record<string, string> = {
    BEGINNER:     'bg-blue-50 text-blue-700 border-blue-200',
    INTERMEDIATE: 'bg-purple-50 text-purple-700 border-purple-200',
    ADVANCED:     'bg-orange-50 text-orange-700 border-orange-200',
    EXPERT:       'bg-red-50 text-red-700 border-red-200',
  }
  return (
    <Badge variant="outline" className={`text-xs ${map[level] ?? ''}`}>
      {level.charAt(0) + level.slice(1).toLowerCase()}
    </Badge>
  )
}

// ── Module Accordion ───────────────────────────────────────────────────────

function ModuleAccordion({
  module,
  isEnrolled,
}: {
  module: CourseModule
  isEnrolled: boolean
}) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border rounded-xl overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-7 w-7 rounded-lg bg-gray-100 flex items-center justify-center shrink-0 text-xs font-bold text-gray-500">
            {module.order}
          </div>
          <div className="min-w-0">
            <p className="font-medium text-sm text-gray-900 truncate">{module.title}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {module.lessonCount ?? 0} lesson{(module.lessonCount ?? 0) !== 1 ? 's' : ''}
              {module.duration ? ` · ${formatDuration(module.duration)}` : ''}
            </p>
          </div>
        </div>
        {open ? <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" /> : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
      </button>

      {open && module.description && (
        <div className="px-4 pb-4 pt-0 border-t bg-gray-50/50">
          <p className="text-sm text-gray-600 mt-3">{module.description}</p>
          {!isEnrolled && (
            <p className="text-xs text-gray-400 flex items-center gap-1 mt-2">
              <Lock className="h-3 w-3" /> Enroll to access lessons
            </p>
          )}
          {isEnrolled && (
            <p className="text-xs text-green-600 flex items-center gap-1 mt-2">
              <CheckCircle className="h-3 w-3" /> Accessible after enrollment
            </p>
          )}
        </div>
      )}
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function PublicCourseDetailPage() {
  const { courseId } = useParams<{ courseId: string }>()
  const { org: activeOrg, user } = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [course, setCourse]               = useState<Course | null>(null)
  const [modules, setModules]             = useState<CourseModule[]>([])
  const [myEnrollment, setMyEnrollment]   = useState<Enrollment | null>(null)
  const [loading, setLoading]             = useState(true)
  const [error, setError]                 = useState<string | null>(null)
  const [enrolling, setEnrolling]         = useState(false)
  const [confirmOpen, setConfirmOpen]     = useState(false)
  const [retryCount, setRetryCount]       = useState(0)

  // ── Fetch ──────────────────────────────────────────────────────────────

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

  // ── Enroll ─────────────────────────────────────────────────────────────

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
        title: '🎉 Enrolled successfully!',
        description: `You are now enrolled in "${course.title}". Start learning!`,
      })
      // Refresh course to update enrollment count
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

  // ── Enroll button logic ────────────────────────────────────────────────

  const enrollmentStatus = myEnrollment?.status
  const isEnrolled = enrollmentStatus === EnrollmentStatus.ACTIVE || enrollmentStatus === EnrollmentStatus.COMPLETED
  const isCancelled = enrollmentStatus === EnrollmentStatus.CANCELLED
  const isFree = !course?.price || course.price === 0

  // ── Loading ────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Skeleton className="h-9 w-20" />
          <Skeleton className="h-8 w-64" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-56 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    )
  }

  if (error || !course) {
    return (
      <div className="p-6 max-w-5xl mx-auto">
        <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
          <AlertCircle className="h-10 w-10 text-red-400 mx-auto mb-3" />
          <p className="text-red-700 font-medium mb-4">{error ?? 'Course not found'}</p>
          <div className="flex gap-3 justify-center">
            <Button onClick={() => setRetryCount(c => c + 1)} variant="outline" className="border-red-300 text-red-700">
              <RefreshCw className="h-4 w-4 mr-2" /> Retry
            </Button>
            <Link href="/dashboard/e-learning/courses">
              <Button variant="ghost">← Back to Catalogue</Button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const totalLessons = modules.reduce((s, m) => s + (m.lessonCount ?? 0), 0)
  const totalDuration = modules.reduce((s, m) => s + (m.duration ?? 0), 0)

  return (
    <div className="p-3 sm:p-4 md:p-6 max-w-5xl mx-auto space-y-6">

      {/* Back */}
      <Link href="/dashboard/e-learning/courses">
        <Button variant="ghost" size="sm" className="gap-2">
          <ArrowLeft className="h-4 w-4" /> Course Catalogue
        </Button>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* ── Left: Course Info ────────────────────────────────────────── */}
        <div className="lg:col-span-2 space-y-6">

          {/* Hero */}
          <div>
            {/* Thumbnail */}
            <div className="relative h-56 sm:h-72 rounded-2xl overflow-hidden bg-gradient-to-br from-blue-100 to-indigo-100 mb-4">
              {course.thumbnail ? (
                <img src={course.thumbnail} alt={course.title} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="h-16 w-16 text-blue-200" />
                </div>
              )}
              {course.isFeatured && (
                <div className="absolute top-3 left-3">
                  <Badge className="bg-yellow-400 text-yellow-900 border-0 text-xs">⭐ Featured</Badge>
                </div>
              )}
            </div>

            {/* Title + badges */}
            <div className="flex items-start gap-3 flex-wrap mb-3">
              {getLevelBadge(course.level)}
              {course.categories?.map(c => (
                <Badge key={c.id} variant="outline" className="text-xs">{c.name}</Badge>
              ))}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-3">{course.title}</h1>

            {/* Stats row */}
            <div className="flex items-center gap-4 text-sm text-gray-500 flex-wrap">
              {course.averageRating && (
                <span className="flex items-center gap-1 text-yellow-600">
                  <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  <span className="font-semibold">{course.averageRating.toFixed(1)}</span>
                  <span className="text-gray-400">({course.totalReviews} reviews)</span>
                </span>
              )}
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" /> {course.currentEnrollments ?? 0} students
              </span>
              {totalLessons > 0 && (
                <span className="flex items-center gap-1">
                  <BookOpen className="h-4 w-4" /> {totalLessons} lessons
                </span>
              )}
              {totalDuration > 0 && (
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" /> {formatDuration(totalDuration)}
                </span>
              )}
            </div>
          </div>

          {/* Description */}
          {course.description && (
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">About this course</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-line">
                  {course.description}
                </p>
              </CardContent>
            </Card>
          )}

          {/* Instructors */}
          {(course.instructors?.length ?? 0) > 0 && (
            <Card className="border-0 shadow-sm">
              <CardHeader className="pb-2">
                <CardTitle className="text-base">Instructors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {course.instructors.map(inst => (
                  <div key={inst.id} className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-blue-700">
                        {inst.user?.firstName?.[0] ?? '?'}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {inst.user?.firstName
                          ? `${inst.user.firstName} ${inst.user.lastName ?? ''}`
                          : inst.user?.email}
                      </p>
                      <p className="text-xs text-gray-500">{inst.role ?? 'Instructor'}</p>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          {/* Curriculum */}
          <Card className="border-0 shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-base">Course Curriculum</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {modules.length === 0 ? (
                <p className="text-sm text-gray-400">No modules added yet.</p>
              ) : (
                modules.map(module => (
                  <ModuleAccordion
                    key={module.id}
                    module={module}
                    isEnrolled={isEnrolled}
                  />
                ))
              )}
            </CardContent>
          </Card>

        </div>

        {/* ── Right: Enrollment Card ───────────────────────────────────── */}
        <div className="lg:col-span-1">
          <div className="sticky top-6 space-y-4">
            <Card className="border shadow-lg">
              <CardContent className="p-5 space-y-4">

                {/* Price */}
                <div className="text-center">
                  <p className={`text-3xl font-bold ${isFree ? 'text-green-600' : 'text-gray-900'}`}>
                    {formatPrice(course.price)}
                  </p>
                  {course.accessDuration && (
                    <p className="text-xs text-gray-500 mt-1">
                      Access for {course.accessDuration} days
                    </p>
                  )}
                </div>

                {/* Enrollment CTA */}
                {isEnrolled ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-center gap-2 p-3 bg-green-50 rounded-xl border border-green-200">
                      <CheckCircle className="h-5 w-5 text-green-600" />
                      <span className="text-sm font-semibold text-green-700">
                        {enrollmentStatus === EnrollmentStatus.COMPLETED ? 'Course Completed!' : 'Enrolled'}
                      </span>
                    </div>
                    {myEnrollment && (
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>Your progress</span>
                          <span className="font-medium">{Math.round(myEnrollment.progress ?? 0)}%</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-blue-500 rounded-full transition-all"
                            style={{ width: `${Math.min(100, myEnrollment.progress ?? 0)}%` }}
                          />
                        </div>
                      </div>
                    )}
                    <Link href="/dashboard/my-learning">
                      <Button className="w-full bg-blue-600 hover:bg-blue-700" size="sm">
                        <Play className="h-4 w-4 mr-2" />
                        {(myEnrollment?.progress ?? 0) > 0 ? 'Continue Learning' : 'Start Learning'}
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {isCancelled && (
                      <p className="text-xs text-orange-600 text-center">
                        Your previous enrollment was cancelled. You can re-enroll.
                      </p>
                    )}
                    {course.enrollmentLimit && course.currentEnrollments >= course.enrollmentLimit ? (
                      <Button className="w-full" disabled>
                        Course Full
                      </Button>
                    ) : (
                      <Button
                        className="w-full bg-blue-600 hover:bg-blue-700 text-base font-semibold h-11"
                        onClick={() => {
                          if (isFree) {
                            handleEnroll()
                          } else {
                            setConfirmOpen(true)
                          }
                        }}
                        disabled={enrolling || course.status !== 'PUBLISHED'}
                      >
                        {enrolling ? (
                          <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Enrolling…</>
                        ) : isFree ? (
                          'Enroll for Free'
                        ) : (
                          `Enroll for ${formatPrice(course.price)}`
                        )}
                      </Button>
                    )}
                    {course.status !== 'PUBLISHED' && (
                      <p className="text-xs text-gray-400 text-center">This course is not yet published</p>
                    )}
                  </div>
                )}

                {/* Course highlights */}
                <div className="space-y-2 pt-2 border-t">
                  <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
                    This course includes
                  </p>
                  <ul className="space-y-1.5 text-xs text-gray-600">
                    {totalLessons > 0 && (
                      <li className="flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        {totalLessons} lessons
                      </li>
                    )}
                    {course.duration && (
                      <li className="flex items-center gap-2">
                        <Clock className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        {formatDuration(course.duration)} of content
                      </li>
                    )}
                    {course.certificateId && (
                      <li className="flex items-center gap-2">
                        <Award className="h-3.5 w-3.5 text-yellow-500 shrink-0" />
                        Certificate of completion
                      </li>
                    )}
                    {course.accessDuration ? (
                      <li className="flex items-center gap-2">
                        <Lock className="h-3.5 w-3.5 text-gray-400 shrink-0" />
                        {course.accessDuration}-day access
                      </li>
                    ) : (
                      <li className="flex items-center gap-2">
                        <CheckCircle className="h-3.5 w-3.5 text-green-500 shrink-0" />
                        Unlimited access
                      </li>
                    )}
                  </ul>
                </div>

                {/* Enrollment limit */}
                {course.enrollmentLimit && (
                  <div className="pt-2 border-t">
                    <div className="flex justify-between text-xs text-gray-500 mb-1">
                      <span>Seats taken</span>
                      <span className="font-medium">
                        {course.currentEnrollments}/{course.enrollmentLimit}
                      </span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          (course.currentEnrollments / course.enrollmentLimit) > 0.8
                            ? 'bg-red-400'
                            : 'bg-blue-400'
                        }`}
                        style={{
                          width: `${Math.min(100, (course.currentEnrollments / course.enrollmentLimit) * 100)}%`,
                        }}
                      />
                    </div>
                    {course.currentEnrollments >= course.enrollmentLimit && (
                      <p className="text-xs text-red-600 text-center mt-1 font-medium">Course is full</p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Tags */}
            {(course.tags?.length ?? 0) > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {course.tags.map(tag => (
                  <Badge key={tag.id} variant="outline" className="text-xs text-gray-500">
                    #{tag.name}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Paid Enrollment Confirm Dialog ───────────────────────────────── */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Confirm Enrollment</DialogTitle>
            <DialogDescription>
              You are about to enroll in a paid course.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-600">Course</span>
                <span className="font-medium text-gray-900 text-right max-w-[200px] truncate">{course.title}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Price</span>
                <span className="font-bold text-gray-900 text-lg">{formatPrice(course.price)}</span>
              </div>
              {course.accessDuration && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Access</span>
                  <span className="text-gray-800">{course.accessDuration} days</span>
                </div>
              )}
            </div>

            <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-lg text-xs text-blue-700">
              <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
              Payment processing is handled externally. Click confirm to record your enrollment.
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setConfirmOpen(false)} disabled={enrolling}>
                Cancel
              </Button>
              <Button
                size="sm"
                className="bg-blue-600 hover:bg-blue-700"
                onClick={handleEnroll}
                disabled={enrolling}
              >
                {enrolling
                  ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Enrolling…</>
                  : 'Confirm Enrollment'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
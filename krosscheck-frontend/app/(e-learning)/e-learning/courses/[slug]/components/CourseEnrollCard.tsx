'use client'

import { Award, BookOpen, CheckCircle, Clock, Infinity, Lock, Loader2, Play, Shield, Video, Download } from 'lucide-react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { Course } from '@/lib/services/courses.service'
import { Enrollment, EnrollmentStatus } from '@/lib/services/enrollments.service'
import { formatDuration, formatPrice } from './course-detail.helpers'

interface CourseEnrollCardProps {
  course: Course
  myEnrollment: Enrollment | null
  isEnrolled: boolean
  isCancelled: boolean
  enrolling: boolean
  totalLessons: number
  totalDuration: number
  onEnrollFree: () => void
  onOpenConfirm: () => void
  onPreviewClick?: () => void
}

export function CourseEnrollCard({
  course,
  myEnrollment,
  isEnrolled,
  isCancelled,
  enrolling,
  totalLessons,
  totalDuration,
  onEnrollFree,
  onOpenConfirm,
  onPreviewClick,
}: CourseEnrollCardProps) {
  const isFree = !course.price || course.price === 0
  const isFull = !!(course.enrollmentLimit && course.currentEnrollments >= course.enrollmentLimit)
  const enrollmentStatus = myEnrollment?.status
  const hasVideoPreview = !!course.videoPreviewUrl
  const { slug } = useParams<{ slug: string }>()

  const getYouTubeThumbnail = (url: string) => {
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=)([^#&?]*).*/
    const match = url.match(regExp)
    const videoId = match && match[2].length === 11 ? match[2] : null
    return videoId ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg` : course.thumbnail || null
  }

  const previewImage = hasVideoPreview ? getYouTubeThumbnail(course.videoPreviewUrl!) : course.thumbnail

  return (
    <div className="bg-white shadow-sm border border-gray-100 overflow-hidden">

      {/* Preview Image with Play Button - only if there's something to show */}
      <div 
        className="relative h-52 cursor-pointer overflow-hidden group"
        onClick={onPreviewClick}
      >
        {previewImage ? (
          <>
            <img
              src={previewImage}
              alt={course.title}
              className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
            />
            <div className="absolute inset-0 bg-black/40 group-hover:bg-black/50 transition-colors" />
          </>
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-blue-600 to-blue-800 flex items-center justify-center">
            <BookOpen className="h-16 w-16 text-white/30" />
          </div>
        )}
        
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="h-16 w-16 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center group-hover:scale-110 transition-transform border-2 border-white/40">
            <Play className="h-7 w-7 text-white fill-white ml-0.5" />
          </div>
        </div>

        {hasVideoPreview && (
          <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm rounded-full px-3 py-1">
            <span className="text-white text-xs font-medium flex items-center gap-1">
              <Video className="h-3 w-3" /> Preview
            </span>
          </div>
        )}
      </div>

      <div className="p-6 space-y-5">

        {/* Price */}
        <div>
          <div className="flex items-baseline gap-3">
            <span className={`text-3xl font-bold ${isFree ? 'text-blue-600' : 'text-gray-900'}`}>
              {formatPrice(course.price)}
            </span>
          </div>
        </div>

        {/* CTA Button */}
        {isEnrolled ? (
          <div className="space-y-3">
            <div className="flex items-center justify-center gap-2 p-3 bg-green-50 rounded-xl border border-green-100">
              <CheckCircle className="h-5 w-5 text-green-600" />
              <span className="text-sm font-semibold text-green-700">
                {enrollmentStatus === EnrollmentStatus.COMPLETED ? 'Course Completed!' : 'Currently Enrolled'}
              </span>
            </div>

            {myEnrollment && (
              <div className="space-y-1.5">
                <div className="flex justify-between text-xs text-gray-600">
                  <span>Your Progress</span>
                  <span className="font-semibold text-blue-600">{Math.round(myEnrollment.progress ?? 0)}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-500 to-blue-600 rounded-full transition-all duration-700"
                    style={{ width: `${Math.min(100, myEnrollment.progress ?? 0)}%` }}
                  />
                </div>
              </div>
            )}

            <Link href={`/dashboard/elearning/${slug}/overview`}>
              <button className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/25">
                <Play className="h-4 w-4 fill-white" />
                {myEnrollment?.progress && myEnrollment.progress > 0 ? 'Continue Learning' : 'Start Learning'}
              </button>
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {isCancelled && (
              <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-center">
                <p className="text-xs text-amber-700">Your previous enrollment was cancelled</p>
              </div>
            )}

            {isFull ? (
              <button disabled className="w-full py-3 rounded-xl bg-gray-100 text-gray-400 text-sm font-semibold cursor-not-allowed">
                Course is Full
              </button>
            ) : (
              <button
                onClick={isFree ? onEnrollFree : onOpenConfirm}
                disabled={enrolling || course.status !== 'PUBLISHED'}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-blue-700 hover:from-blue-700 hover:to-blue-800 text-white text-sm font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed shadow-lg shadow-blue-500/25"
              >
                {enrolling ? (
                  <><Loader2 className="h-4 w-4 animate-spin" /> Processing...</>
                ) : isFree ? (
                  'Enroll for Free'
                ) : (
                  `Enroll Now · ${formatPrice(course.price)}`
                )}
              </button>
            )}

            {!isFree && (
              <p className="text-xs text-gray-500 text-center flex items-center justify-center gap-1">
                <Shield className="h-3 w-3" /> 30-Day Money-Back Guarantee
              </p>
            )}

            {course.status !== 'PUBLISHED' && (
              <p className="text-xs text-amber-600 text-center bg-amber-50 rounded-lg p-2">
                This course is not yet published
              </p>
            )}
          </div>
        )}

        {/* Course Includes - using actual course data */}
        <div className="pt-4 border-t border-gray-100 space-y-3">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">This course includes</p>
          <div className="space-y-2.5">
            {totalLessons > 0 && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <BookOpen className="h-4 w-4 text-blue-500 shrink-0" />
                <span>{totalLessons} on-demand lessons</span>
              </div>
            )}
            {totalDuration > 0 && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Clock className="h-4 w-4 text-blue-500 shrink-0" />
                <span>{formatDuration(totalDuration)} of content</span>
              </div>
            )}
            {course.accessDuration ? (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Lock className="h-4 w-4 text-blue-500 shrink-0" />
                <span>{course.accessDuration}-day access window</span>
              </div>
            ) : (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Infinity className="h-4 w-4 text-blue-500 shrink-0" />
                <span>Full lifetime access</span>
              </div>
            )}
            {course.hasCertificate && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Award className="h-4 w-4 text-amber-500 shrink-0" />
                <span>Certificate of completion</span>
              </div>
            )}
            {course.hasDownloadables && (
              <div className="flex items-center gap-3 text-sm text-gray-700">
                <Download className="h-4 w-4 text-blue-500 shrink-0" />
                <span>Downloadable resources</span>
              </div>
            )}
          </div>
        </div>

        {/* Seat capacity - only if enrollmentLimit exists */}
        {course.enrollmentLimit && (
          <div className="pt-3 border-t border-gray-100 space-y-2">
            <div className="flex justify-between text-xs text-gray-600">
              <span>Available seats</span>
              <span className="font-semibold">
                {course.enrollmentLimit - (course.currentEnrollments ?? 0)} left
              </span>
            </div>
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all bg-gradient-to-r from-blue-500 to-blue-600"
                style={{
                  width: `${((course.currentEnrollments ?? 0) / course.enrollmentLimit) * 100}%`,
                }}
              />
            </div>
            {isFull && (
              <p className="text-xs text-red-500 font-medium text-center">All seats taken</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
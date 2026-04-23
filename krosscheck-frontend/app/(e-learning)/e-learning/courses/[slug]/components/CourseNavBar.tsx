// components/course-detail/CourseNavBar.tsx
'use client'

import { ArrowLeft, Loader2 } from 'lucide-react'
import Link from 'next/link'
import { Course } from '@/lib/services/courses.service'
import { EnrollmentStatus } from '@/lib/services/enrollments.service'
import { formatPrice } from './course-detail.helpers'

interface CourseNavBarProps {
  course: Course
  enrollmentStatus?: string
  isEnrolled: boolean
  enrolling: boolean
  isFree: boolean
  showCta: boolean           // controlled by IntersectionObserver in parent
  onEnrollFree: () => void
  onOpenConfirm: () => void
}

export function CourseNavBar({
  course,
  isEnrolled,
  enrolling,
  isFree,
  showCta,
  onEnrollFree,
  onOpenConfirm,
}: CourseNavBarProps) {
  return (
    <div className="sticky top-0 z-40 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 flex items-center justify-between h-14">

        <Link href="/dashboard/e-learning/courses">
          <button className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors">
            <ArrowLeft className="h-4 w-4" />
            Course Catalogue
          </button>
        </Link>

        {/* Only show CTA once the sidebar card has scrolled out of view */}
        {showCta && (
          <div className="flex items-center gap-4">
            <span
              className="hidden sm:block text-sm font-semibold text-gray-800 truncate max-w-xs"
              style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
            >
              {course.title}
            </span>

            {isEnrolled ? (
              <Link href="/dashboard/my-learning">
                <button className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors">
                  Go to Course →
                </button>
              </Link>
            ) : (
              <button
                onClick={isFree ? onEnrollFree : onOpenConfirm}
                disabled={enrolling}
                className="px-4 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors disabled:opacity-60 flex items-center gap-2"
              >
                {enrolling
                  ? <Loader2 className="h-4 w-4 animate-spin" />
                  : isFree
                    ? 'Enroll Free'
                    : `${formatPrice(course.price)} · Enroll`}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
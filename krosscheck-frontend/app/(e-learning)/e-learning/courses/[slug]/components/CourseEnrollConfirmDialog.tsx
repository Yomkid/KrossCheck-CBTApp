// components/course-detail/CourseEnrollConfirmDialog.tsx
'use client'

import { CheckCircle, Loader2 } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Course } from '@/lib/services/courses.service'
import { formatPrice } from './course-detail.helpers'

interface CourseEnrollConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: Course
  enrolling: boolean
  onConfirm: () => void
}

export function CourseEnrollConfirmDialog({
  open,
  onOpenChange,
  course,
  enrolling,
  onConfirm,
}: CourseEnrollConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle
            className="text-xl font-black"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Confirm Enrollment
          </DialogTitle>
          <DialogDescription>
            Review the details below before enrolling.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 pt-2">
          {/* Summary */}
          <div className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-100">
            <div className="flex justify-between items-start gap-4">
              <span className="text-sm text-gray-500">Course</span>
              <span className="text-sm font-semibold text-gray-900 text-right">
                {course.title}
              </span>
            </div>
            <div className="flex justify-between items-center border-t border-gray-200 pt-3">
              <span className="text-sm text-gray-500">Amount</span>
              <span
                className="text-2xl font-black text-blue-700"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                {formatPrice(course.price)}
              </span>
            </div>
            {course.accessDuration && (
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-500">Access</span>
                <span className="text-sm font-medium text-gray-800">
                  {course.accessDuration} days
                </span>
              </div>
            )}
          </div>

          {/* Note */}
          <div className="flex items-start gap-2.5 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
            <CheckCircle className="h-4 w-4 shrink-0 mt-0.5" />
            Payment is handled externally. Clicking confirm records your enrollment immediately.
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-1">
            <button
              onClick={() => onOpenChange(false)}
              disabled={enrolling}
              className="px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-semibold text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onConfirm}
              disabled={enrolling}
              className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold transition-colors flex items-center gap-2 disabled:opacity-60"
            >
              {enrolling
                ? <><Loader2 className="h-4 w-4 animate-spin" /> Enrolling…</>
                : 'Confirm Enrollment'}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
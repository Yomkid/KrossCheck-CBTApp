// components/course-detail/CourseEnrollConfirmDialog.tsx
'use client'

import { Loader2, Wallet, CreditCard } from 'lucide-react'
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Course } from '@/lib/services/courses.service'
import { formatPrice } from './course-detail.helpers'

interface CourseEnrollConfirmDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  course: Course
  enrolling: boolean
  onWalletPay: () => void
  onPaystackPay: () => void
}

export function CourseEnrollConfirmDialog({
  open,
  onOpenChange,
  course,
  enrolling,
  onWalletPay,
  onPaystackPay,
}: CourseEnrollConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader>
          <DialogTitle
            className="text-xl font-black"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Choose Payment Method
          </DialogTitle>
          <DialogDescription>
            You are about to enroll in <strong>{course.title}</strong>. Select your payment method.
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

          {/* Payment Options */}
          <div className="space-y-3">
            <Button
              onClick={onWalletPay}
              disabled={enrolling}
              className="w-full bg-green-600 hover:bg-green-700 gap-2"
              size="lg"
            >
              <Wallet className="h-4 w-4" />
              {enrolling ? 'Processing...' : 'Pay with Wallet'}
            </Button>
            <Button
              onClick={onPaystackPay}
              disabled={enrolling}
              className="w-full bg-blue-600 hover:bg-blue-700 gap-2"
              size="lg"
            >
              <CreditCard className="h-4 w-4" />
              {enrolling ? 'Processing...' : 'Pay with Card (Paystack)'}
            </Button>
          </div>

          {/* Note */}
          <div className="flex items-start gap-2.5 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-700">
            <CreditCard className="h-4 w-4 shrink-0 mt-0.5" />
            Payment is secure. After successful payment, you will be automatically enrolled.
          </div>

          {/* Cancel button */}
          <div className="flex justify-center pt-1">
            <button
              onClick={() => onOpenChange(false)}
              disabled={enrolling}
              className="px-4 py-2 rounded-xl text-sm font-medium text-gray-500 hover:text-gray-700 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
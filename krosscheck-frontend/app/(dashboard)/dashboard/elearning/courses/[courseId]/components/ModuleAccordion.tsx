// components/course-detail/ModuleAccordion.tsx
'use client'

import { useState } from 'react'
import { CheckCircle, ChevronDown, ChevronUp, Lock } from 'lucide-react'
import { CourseModule } from '@/lib/services/modules.service'
import { formatDuration } from './course-detail.helpers'

interface ModuleAccordionProps {
  module: CourseModule
  isEnrolled: boolean
}

export function ModuleAccordion({ module, isEnrolled }: ModuleAccordionProps) {
  const [open, setOpen] = useState(false)

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        className="w-full flex items-center justify-between p-4 text-left bg-white hover:bg-gray-50 transition-colors"
        onClick={() => setOpen(prev => !prev)}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span className="h-7 w-7 rounded-md bg-blue-50 border border-blue-100 flex items-center justify-center shrink-0 text-xs font-bold text-blue-700">
            {module.order}
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-sm text-gray-900 truncate">{module.title}</p>
            <p className="text-xs text-gray-400 mt-0.5">
              {module.lessonCount ?? 0} lesson{(module.lessonCount ?? 0) !== 1 ? 's' : ''}
              {module.duration ? ` · ${formatDuration(module.duration)}` : ''}
            </p>
          </div>
        </div>
        {open
          ? <ChevronUp className="h-4 w-4 text-gray-400 shrink-0" />
          : <ChevronDown className="h-4 w-4 text-gray-400 shrink-0" />}
      </button>

      {open && (
        <div className="px-4 pb-4 pt-3 bg-gray-50 border-t border-gray-100">
          {module.description && (
            <p className="text-sm text-gray-600 mb-3">{module.description}</p>
          )}
          {isEnrolled ? (
            <p className="text-xs text-blue-600 flex items-center gap-1.5">
              <CheckCircle className="h-3.5 w-3.5" />
              Accessible in your learning dashboard
            </p>
          ) : (
            <p className="text-xs text-gray-400 flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5" />
              Enroll to access lesson content
            </p>
          )}
        </div>
      )}
    </div>
  )
}
// components/course-detail/ModuleAccordion.tsx
'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useAuth } from '@/contexts/AuthContext'
import { ChevronDown, ChevronUp, Lock, Play, FileText, Video, CheckCircle } from 'lucide-react'
import { CourseModule } from '@/lib/services/modules.service'
import { lessonsService } from '@/lib/services/lessons.service'
import { formatDuration } from './course-detail.helpers'

interface Lesson {
  id: string
  title: string
  type: string
  duration?: number
  order: number
  isLocked: boolean
  allowPreview: boolean
  completed?: boolean
}

interface ModuleAccordionProps {
  module: CourseModule
  courseId: string
  isEnrolled: boolean
}

export function ModuleAccordion({ module, courseId, isEnrolled }: ModuleAccordionProps) {
  const { org: activeOrg } = useAuth()
  const [open, setOpen] = useState(false)
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loadingLessons, setLoadingLessons] = useState(false)

  // Load lessons when accordion opens
  useEffect(() => {
    if (open && lessons.length === 0 && !loadingLessons) {
      loadLessons()
    }
  }, [open])

  const loadLessons = async () => {
    setLoadingLessons(true)
    try {
      let lessonsData
      
      if (isEnrolled && activeOrg?.id) {
        // Enrolled user - get from org route
        lessonsData = await lessonsService.getModuleLessons(module.id, activeOrg.id)
        // Mark as not locked since enrolled
        lessonsData = lessonsData.map((l: any) => ({ ...l, isLocked: false, completed: l.progress?.completed || false }))
      } else {
        // Not enrolled - get from public route with lock status
        lessonsData = await lessonsService.getPublicModuleLessons(module.id)
      }
      
      setLessons(lessonsData)
    } catch (error) {
      console.error('Error loading lessons:', error)
    } finally {
      setLoadingLessons(false)
    }
  }

  const getLessonIcon = (type: string, isLocked: boolean, completed?: boolean) => {
    if (completed) return <CheckCircle className="h-4 w-4 text-green-500" />
    if (isLocked) return <Lock className="h-4 w-4 text-gray-400" />
    switch (type) {
      case 'VIDEO':
        return <Video className="h-4 w-4 text-blue-500" />
      case 'TEXT':
        return <FileText className="h-4 w-4 text-gray-500" />
      default:
        return <Play className="h-4 w-4 text-gray-500" />
    }
  }

  const getLessonUrl = (lessonId: string, isLocked: boolean, allowPreview: boolean) => {
    if (isLocked && !allowPreview) return '#'
    if (isEnrolled) {
      return `/dashboard/e-learning/courses/${courseId}/learn/${lessonId}`
    }
    return `/courses/${courseId}/preview/${lessonId}`
  }

  const completedCount = lessons.filter(l => l.completed).length
  const progressPercent = lessons.length > 0 ? (completedCount / lessons.length) * 100 : 0

  return (
    <div className="border-t border-gray-100">
      {/* Module Header - Click to expand */}
      <button
        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3">
            <span className="font-medium text-gray-900">
              {module.order}. {module.title}
            </span>
            {module.duration && (
              <span className="text-xs text-gray-400">
                {formatDuration(module.duration)}
              </span>
            )}
          </div>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-gray-400">
              {module.lessonCount || lessons.length} lessons
            </span>
            {isEnrolled && progressPercent > 0 && (
              <div className="flex items-center gap-2">
                <div className="w-24 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-green-500 rounded-full transition-all"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <span className="text-xs text-green-600">
                  {Math.round(progressPercent)}% complete
                </span>
              </div>
            )}
          </div>
        </div>
        {open ? (
          <ChevronUp className="h-5 w-5 text-gray-400 shrink-0" />
        ) : (
          <ChevronDown className="h-5 w-5 text-gray-400 shrink-0" />
        )}
      </button>

      {/* Module Description */}
      {open && module.description && (
        <div className="px-4 pb-2 text-sm text-gray-500 border-b border-gray-100">
          {module.description}
        </div>
      )}

      {/* Lessons List */}
      {open && (
        <div className="bg-gray-50/50">
          {loadingLessons ? (
            <div className="p-4 text-center text-gray-400 text-sm">
              Loading lessons...
            </div>
          ) : lessons.length === 0 ? (
            <div className="p-4 text-center text-gray-400 text-sm">
              No lessons in this module yet.
            </div>
          ) : (
            lessons.map((lesson, idx) => {
              const isLocked = lesson.isLocked && !lesson.allowPreview
              const lessonUrl = getLessonUrl(lesson.id, isLocked, lesson.allowPreview)
              
              return (
                <Link
                  key={lesson.id}
                  href={lessonUrl}
                  className={`flex items-center gap-3 px-4 py-3 hover:bg-gray-100 transition-colors group ${
                    isLocked ? 'cursor-not-allowed opacity-60' : ''
                  }`}
                  onClick={(e) => {
                    if (isLocked) {
                      e.preventDefault()
                    }
                  }}
                >
                  <div className="w-6">
                    {getLessonIcon(lesson.type, isLocked, lesson.completed)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-gray-400 w-5">
                        {idx + 1}
                      </span>
                      <span className="text-sm text-gray-800 truncate">
                        {lesson.title}
                      </span>
                    </div>
                  </div>
                  <div className="text-xs text-gray-400">
                    {formatDuration(lesson.duration)}
                  </div>
                  {lesson.allowPreview && !isEnrolled && (
                    <span className="text-xs bg-gray-200 text-gray-600 px-2 py-0.5 rounded">
                      Preview
                    </span>
                  )}
                  {lesson.completed && (
                    <CheckCircle className="h-4 w-4 text-green-500" />
                  )}
                </Link>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
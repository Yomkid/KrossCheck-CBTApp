import { CourseLevel } from '@/lib/services/courses.service'

export function formatDuration(minutes?: number): string | null {
  if (!minutes) return null
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  if (h === 0) return `${m}m`
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

export function formatPrice(price?: number): string {
  if (!price || price === 0) return 'Free'
  return `₦${Number(price).toLocaleString()}`
}

export function getLevelColor(level?: CourseLevel): string {
  const map: Record<string, string> = {
    BEGINNER:     'bg-blue-50 text-blue-700 border-blue-200',
    INTERMEDIATE: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    ADVANCED:     'bg-amber-50 text-amber-700 border-amber-200',
    EXPERT:       'bg-red-50 text-red-700 border-red-200',
  }
  return map[level ?? ''] ?? 'bg-gray-100 text-gray-600 border-gray-200'
}
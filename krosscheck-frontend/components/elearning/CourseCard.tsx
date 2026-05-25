// components/e-learning/CourseCard.tsx
'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { Star, StarHalf, Play, Clock, BookOpen } from 'lucide-react'
import { Course } from '@/lib/services/courses.service'

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Check if a URL is local (starts with /) or from a known domain */
function isLocalOrKnownUrl(url: string): boolean {
  if (url.startsWith('/') || url.startsWith('data:')) return true
  // Add your own domains here
  const knownHosts = ['krosscheckapp.com', 'srv.krosscheckapp.com', 'localhost']
  try {
    return knownHosts.includes(new URL(url).hostname)
  } catch {
    return false
  }
}

/** Safe image component that uses next/image for local, regular img for external */
function SafeImage({ src, alt, fill, className, style }: {
  src: string
  alt: string
  fill?: boolean
  className?: string
  style?: React.CSSProperties
}) {
  const fallback = '/assets/img/course-placeholder.png'
  const imageSrc = src || fallback

  // For local images, use next/image for optimization
  if (isLocalOrKnownUrl(imageSrc)) {
    return (
      <Image
        src={imageSrc}
        alt={alt}
        fill={fill}
        className={className}
        onError={(e) => {
          // Fallback on error
          const target = e.target as HTMLImageElement
          target.src = fallback
        }}
      />
    )
  }

  // For external URLs, use regular img tag
  if (fill) {
    return (
      <img
        src={imageSrc}
        alt={alt}
        className={className}
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', ...style }}
        loading="lazy"
        onError={(e) => {
          const target = e.target as HTMLImageElement
          target.src = fallback
        }}
      />
    )
  }

  return (
    <img
      src={imageSrc}
      alt={alt}
      className={className}
      loading="lazy"
      onError={(e) => {
        const target = e.target as HTMLImageElement
        target.src = fallback
      }}
    />
  )
}

function StarRating({ rating, count, size = 'sm' }: { rating: number; count?: number; size?: 'sm' | 'md' }) {
  const stars = []
  const fullStars = Math.floor(rating)
  const hasHalf = rating - fullStars >= 0.5
  const starSize = size === 'sm' ? 'w-3 h-3' : 'w-4 h-4'

  for (let i = 0; i < 5; i++) {
    if (i < fullStars) {
      stars.push(<Star key={i} className={`${starSize} text-yellow-500 fill-yellow-500 flex-shrink-0`} />)
    } else if (i === fullStars && hasHalf) {
      stars.push(<StarHalf key={i} className={`${starSize} text-yellow-500 fill-yellow-500 flex-shrink-0`} />)
    } else {
      stars.push(<Star key={i} className={`${starSize} text-gray-300 flex-shrink-0`} />)
    }
  }

  return (
    <div className="flex items-center gap-1.5">
      <span className="font-bold text-gray-900 text-xs">{rating.toFixed(1)}</span>
      <div className="flex gap-0.5">{stars}</div>
      {count !== undefined && (
        <span className="text-gray-500 text-xs ml-1">({count.toLocaleString()})</span>
      )}
    </div>
  )
}

// ─── CourseCard Component ────────────────────────────────────────────────────

interface CourseCardProps {
  course: Course
  variant?: 'grid' | 'list'
  href?: string
}

export function CourseCard({ course, variant = 'grid', href }: CourseCardProps) {
  const [isHovered, setIsHovered] = useState(false)
  const courseUrl = href || `/e-learning/courses/${course.slug}`

  const formatPrice = (price?: number) => {
    if (!price || price === 0) return 'Free'
    return `₦${price.toLocaleString()}`
  }

  const formatDuration = (minutes?: number) => {
    if (!minutes) return ''
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    if (h === 0) return `${m}m`
    return m === 0 ? `${h}h` : `${h}h ${m}m`
  }

  if (variant === 'list') {
    return (
      <Link href={courseUrl} className="flex items-start gap-4 border-b border-gray-200 pb-4 hover:bg-gray-50 transition-colors group">
        <div className="relative flex-shrink-0 w-[120px] h-[80px] rounded overflow-hidden bg-gray-100">
          <SafeImage
            src={course.thumbnail || '/assets/img/course-placeholder.png'}
            alt={course.title}
            fill
            className="object-cover"
          />
        </div>
        <div className="flex flex-col justify-center flex-1 min-w-0">
          <h4 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-1">
            {course.title}
          </h4>
          {course.instructors?.[0] && (
            <p className="text-gray-600 text-xs mb-1">
              {course.instructors[0].user?.firstName} {course.instructors[0].user?.lastName || ''}
            </p>
          )}
          {course.averageRating && <StarRating rating={course.averageRating} count={course.totalReviews} />}
          <div className="flex items-center gap-3 text-xs text-gray-500 mt-1">
            {course.duration && <span>{formatDuration(course.duration)}</span>}
            {course.totalLessons > 0 && <><span>·</span><span>{course.totalLessons} lessons</span></>}
            {course.level && <><span>·</span><span>{course.level.charAt(0) + course.level.slice(1).toLowerCase()}</span></>}
          </div>
          <p className="font-bold text-sm text-gray-900 mt-1">{formatPrice(course.price)}</p>
        </div>
      </Link>
    )
  }

  // Grid variant
  return (
    <Link
      href={courseUrl}
      className="bg-white border border-gray-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-300 flex flex-col group"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Image Container */}
      <div className="relative overflow-hidden bg-gray-100" style={{ height: '180px' }}>
        <SafeImage
          src={course.thumbnail || '/assets/img/course-placeholder.png'}
          alt={course.title}
          fill
          className={`transition-transform duration-500 ${isHovered ? 'scale-110' : 'scale-100'}`}
          style={{ objectFit: 'cover' }}
        />
        {/* Badge */}
        {course.isFeatured && (
          <span className="absolute top-2.5 left-2.5 text-xs font-bold px-2.5 py-1 rounded bg-yellow-400 text-yellow-900 z-10">
            Bestseller
          </span>
        )}
        {/* Hover Play Button */}
        <div className={`absolute inset-0 bg-black/40 flex items-center justify-center transition-opacity duration-300 z-10 ${isHovered ? 'opacity-100' : 'opacity-0'}`}>
          <div className="bg-white text-gray-900 rounded-full p-3 shadow-lg transform transition-transform hover:scale-110">
            <Play size={18} fill="currentColor" />
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        {course.categories && course.categories.length > 0 && (
          <span className="text-xs font-medium text-blue-600 mb-1.5">{course.categories[0].name}</span>
        )}
        <h3 className="font-bold text-sm text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-2 mb-1.5">
          {course.title}
        </h3>
        {course.instructors?.[0] && (
          <p className="text-gray-600 text-xs mb-2">
            {course.instructors[0].user?.firstName} {course.instructors[0].user?.lastName || ''}
          </p>
        )}
        <div className="mb-2">
          {course.averageRating ? (
            <StarRating rating={course.averageRating} count={course.totalReviews} />
          ) : (
            <span className="text-xs text-gray-400">No ratings yet</span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-gray-500 mb-2">
          {course.duration && <span className="flex items-center gap-1"><Clock size={12} />{formatDuration(course.duration)}</span>}
          {course.totalLessons > 0 && <span className="flex items-center gap-1"><BookOpen size={12} />{course.totalLessons} lessons</span>}
        </div>
        <p className="font-bold text-sm text-gray-900 mt-auto">{formatPrice(course.price)}</p>
      </div>
    </Link>
  )
}

export { StarRating }
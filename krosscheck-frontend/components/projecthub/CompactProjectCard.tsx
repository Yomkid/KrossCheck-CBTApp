'use client'

import Link from 'next/link'
import { BookOpen, Code2, Layers, Download, Star, ChevronRight } from 'lucide-react'
import { CategoryBadge } from './CategoryBadge'
import { CreatorAvatar } from './CreatorAvatar'
import { StarRating } from './StarRating'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import type { HubProject } from '@/lib/services/projecthub.service'

const CATEGORY_ICONS = {
  ACADEMIC: BookOpen,
  PRACTICAL: Code2,
  HYBRID: Layers,
}

const THUMB_BG: Record<string, string> = {
  ACADEMIC: 'bg-blue-50',
  PRACTICAL: 'bg-emerald-50',
  HYBRID: 'bg-amber-50',
}

const THUMB_ICON: Record<string, string> = {
  ACADEMIC: 'text-blue-300',
  PRACTICAL: 'text-emerald-300',
  HYBRID: 'text-amber-300',
}

interface ProjectCardProps {
  project: HubProject
  className?: string
  layout?: 'horizontal' | 'vertical'
}

// Compact Horizontal Card
export function CompactProjectCard({ project, className }: ProjectCardProps) {
  const Icon = CATEGORY_ICONS[project.category]
  const discount = project.originalPrice
    ? Math.round(((project.originalPrice - project.price) / project.originalPrice) * 100)
    : null

  return (
    <Link
      href={`/projecthub/projects/${project.slug}`}
      className={cn(
        'group flex flex-row items-center gap-3 rounded-lg border bg-card p-3',
        'hover:border-foreground/20 hover:shadow-sm transition-all duration-150',
        className,
      )}
    >
      {/* Small thumbnail */}
      <div className={cn(
        'relative flex items-center justify-center w-16 h-16 rounded-lg flex-shrink-0',
        THUMB_BG[project.category]
      )}>
        <Icon className={cn('h-6 w-6', THUMB_ICON[project.category])} />
        {discount && (
          <span className="absolute -top-1 -right-1 text-[8px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-1.5 py-0.5">
            {discount}%
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="text-sm font-medium text-foreground leading-snug line-clamp-1 group-hover:text-primary transition-colors">
            {project.title}
          </p>
          <CategoryBadge category={project.category} />
        </div>
        
        <div className="flex items-center gap-2 mt-0.5">
          <CreatorAvatar
            user={project.creator?.user}
            creatorId={project.creatorId}
            isVerified={project.creator?.isVerified}
            size="sm"
          />
          <span className="text-[10px] text-muted-foreground truncate">
            {project.creator?.user?.firstName} {project.creator?.user?.lastName}
          </span>
        </div>

        <div className="flex items-center justify-between mt-1">
          <span className="text-sm font-bold text-foreground">{formatCurrency(project.price)}</span>
          <div className="flex items-center gap-2">
            {project.averageRating && (
              <StarRating rating={project.averageRating} reviews={project.totalReviews} showCount={false} />
            )}
            <span className="flex items-center gap-0.5 text-[10px] text-muted-foreground">
              <Download className="h-3 w-3" />
              {project.totalSales}
            </span>
          </div>
        </div>
      </div>

      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 group-hover:text-primary transition-colors" />
    </Link>
  )
}
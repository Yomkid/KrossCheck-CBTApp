'use client'

import Link from 'next/link'
import { BookOpen, Code2, Layers, Download, Star, ChevronRight } from 'lucide-react'
import { CategoryBadge } from './CategoryBadge'
import { CreatorAvatar } from './CreatorAvatar'
import { StarRating } from './StarRating'
import { cn, formatCurrency } from '@/lib/utils/projecthub'
import type { HubProject } from '@/types/projecthub'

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

export function InlineProjectCard({ project, className, layout = 'vertical' }: ProjectCardProps) {
  const Icon = CATEGORY_ICONS[project.category]
  const discount = project.originalPrice
    ? Math.round(((project.originalPrice - project.price) / project.originalPrice) * 100)
    : null

  // Horizontal layout
  if (layout === 'horizontal') {
    return (
      <Link
        href={`/projecthub/projects/${project.slug}`}
        className={cn(
          'group flex flex-row rounded-xl border bg-card overflow-hidden',
          'hover:border-foreground/20 hover:shadow-sm transition-all duration-150',
          className,
        )}
      >
        {/* Thumbnail - smaller on horizontal */}
        <div className={cn(
          'relative flex items-center justify-center w-[140px] h-[140px] flex-shrink-0',
          THUMB_BG[project.category]
        )}>
          <Icon className={cn('h-10 w-10', THUMB_ICON[project.category])} />

          {/* Badges */}
          <div className="absolute top-2 left-2">
            <CategoryBadge category={project.category} />
          </div>
          {project.isFeatured && (
            <span className="absolute top-2 right-2 text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
              ⭐ Featured
            </span>
          )}
          {discount && (
            <span className="absolute bottom-2 right-2 text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
              {discount}% off
            </span>
          )}
        </div>

        {/* Body - horizontal */}
        <div className="flex flex-col flex-1 p-4 gap-2 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
              {project.title}
            </p>
            <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 group-hover:text-primary transition-colors" />
          </div>

          {/* Description or short description */}
          {project.shortDescription && (
            <p className="text-xs text-muted-foreground line-clamp-2">
              {project.shortDescription}
            </p>
          )}

          {/* Creator row */}
          <div className="flex items-center gap-1.5 mt-auto">
            <CreatorAvatar
              user={project.creator?.user}
              creatorId={project.creatorId}
              isVerified={project.creator?.isVerified}
              size="sm"
            />
            <span className="text-[11px] text-muted-foreground truncate">
              {project.creator?.user?.firstName} {project.creator?.user?.lastName}
            </span>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between pt-1 border-t border-border/60">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-foreground">{formatCurrency(project.price)}</span>
              {project.originalPrice && (
                <span className="text-[10px] text-muted-foreground line-through">{formatCurrency(project.originalPrice)}</span>
              )}
            </div>
            <div className="flex items-center gap-3">
              {project.averageRating && (
                <StarRating rating={project.averageRating} reviews={project.totalReviews} showCount={false} />
              )}
              <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
                <Download className="h-3 w-3" />
                {project.totalSales}
              </span>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // Vertical layout (original)
  return (
    <Link
      href={`/projecthub/projects/${project.slug}`}
      className={cn(
        'group flex flex-col rounded-xl border bg-card overflow-hidden',
        'hover:border-foreground/20 hover:shadow-sm transition-all duration-150',
        className,
      )}
    >
      {/* Thumbnail */}
      <div className={cn('relative flex items-center justify-center h-[120px]', THUMB_BG[project.category])}>
        <Icon className={cn('h-10 w-10', THUMB_ICON[project.category])} />

        {/* Badges */}
        <div className="absolute top-2 left-2">
          <CategoryBadge category={project.category} />
        </div>
        {project.isFeatured && (
          <span className="absolute top-2 right-2 text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200 rounded-full px-2 py-0.5">
            ⭐ Featured
          </span>
        )}
        {discount && (
          <span className="absolute bottom-2 right-2 text-[10px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full px-2 py-0.5">
            {discount}% off
          </span>
        )}
      </div>

      {/* Body */}
      <div className="flex flex-col flex-1 p-3 gap-2">
        <p className="text-[13px] font-medium text-foreground leading-snug line-clamp-2 group-hover:text-primary transition-colors">
          {project.title}
        </p>

        {/* Creator row */}
        <div className="flex items-center gap-1.5 mt-auto">
          <CreatorAvatar
            user={project.creator?.user}
            creatorId={project.creatorId}
            isVerified={project.creator?.isVerified}
            size="sm"
          />
          <span className="text-[11px] text-muted-foreground truncate">
            {project.creator?.user?.firstName} {project.creator?.user?.lastName}
          </span>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between pt-1 border-t border-border/60">
          <div className="flex flex-col">
            <span className="text-[13px] font-semibold text-foreground">{formatCurrency(project.price)}</span>
            {project.originalPrice && (
              <span className="text-[10px] text-muted-foreground line-through">{formatCurrency(project.originalPrice)}</span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            {project.averageRating && (
              <StarRating rating={project.averageRating} reviews={project.totalReviews} showCount={false} />
            )}
            <span className="flex items-center gap-0.5 text-[11px] text-muted-foreground">
              <Download className="h-3 w-3" />
              {project.totalSales}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}
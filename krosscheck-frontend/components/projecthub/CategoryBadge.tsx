import { cn, getCategoryColor } from '@/lib/utils/projecthub'
import type { ProjectType } from '@/types/projecthub'

const LABELS: Record<ProjectType, string> = {
  ACADEMIC: 'Academic',
  PRACTICAL: 'Practical',
  HYBRID: 'Hybrid',
}

interface CategoryBadgeProps {
  category: ProjectType
  className?: string
  size?: 'sm' | 'md'
}

export function CategoryBadge({ category, className, size = 'sm' }: CategoryBadgeProps) {
  const { badge } = getCategoryColor(category)
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border font-medium',
        size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs',
        badge,
        className,
      )}
    >
      {LABELS[category]}
    </span>
  )
}
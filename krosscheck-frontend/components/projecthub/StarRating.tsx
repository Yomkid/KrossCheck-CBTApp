import { cn } from '@/lib/utils'
import { Star } from 'lucide-react'

interface StarRatingProps {
  rating: number
  reviews?: number
  className?: string
  showCount?: boolean
}

export function StarRating({ rating, reviews, className, showCount = true }: StarRatingProps) {
  return (
    <span className={cn('inline-flex items-center gap-1 text-xs text-muted-foreground', className)}>
      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
      <span className="font-medium text-foreground">{rating.toFixed(1)}</span>
      {showCount && reviews !== undefined && (
        <span>({reviews})</span>
      )}
    </span>
  )
}
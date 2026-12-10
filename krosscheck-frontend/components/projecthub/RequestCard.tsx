'use client'

import Link from 'next/link'
import { Clock, Users, Banknote, ChevronRight, FileText, Code2, Layers } from 'lucide-react'
import { CategoryBadge } from './CategoryBadge'
import { cn, formatCurrency, daysUntil, timeAgo } from '@/lib/utils/projecthub'
import type { HubRequest } from '@/lib/services/projecthub.service'

interface RequestCardProps {
  request: HubRequest
  className?: string
  /** Show a "Bid" CTA — used on the creator job feed */
  showBidCta?: boolean
}

export function RequestCard({ request, className, showBidCta = false }: RequestCardProps) {
  const deadlineDays = daysUntil(request.deadline)
  const isUrgent = deadlineDays <= 3

  return (
    <div className={cn('group rounded-xl border bg-card p-4 flex flex-col gap-3', className)}>
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="flex-1 min-w-0">
          <Link
            href={`/projecthub/requests/${request.id}`}
            className="text-[13px] font-medium text-foreground leading-snug hover:text-primary transition-colors line-clamp-2"
          >
            {request.title}
          </Link>
        </div>
        <div className="flex-shrink-0 text-right">
          <p className="text-sm font-semibold text-foreground">{formatCurrency(request.budget)}</p>
          <p className="text-[10px] text-muted-foreground">budget</p>
        </div>
      </div>

      {/* Description */}
      <p className="text-[12px] text-muted-foreground leading-relaxed line-clamp-2">
        {request.description}
      </p>

      {/* Tags row */}
      <div className="flex flex-wrap items-center gap-1.5">
        <CategoryBadge category={request.category} />
        {request.institutionLevel && (
          <span className="text-[11px] border rounded-full px-2 py-0.5 text-muted-foreground">
            {request.institutionLevel}
          </span>
        )}
        {request.techStack.slice(0, 3).map(t => (
          <span key={t} className="text-[10px] bg-muted text-muted-foreground rounded px-1.5 py-0.5">{t}</span>
        ))}
        {request.deliverableTypes.map(d => (
          <span key={d} className="text-[10px] bg-muted text-muted-foreground rounded px-1.5 py-0.5">
            {d.replace('_', ' ')}
          </span>
        ))}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-2 border-t border-border/60">
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span className="flex items-center gap-1">
            <Users className="h-3 w-3" />
            {request._count?.bids ?? 0} bid{request._count?.bids !== 1 ? 's' : ''}
          </span>
          <span className={cn('flex items-center gap-1', isUrgent && 'text-rose-600 font-medium')}>
            <Clock className="h-3 w-3" />
            {deadlineDays === 0 ? 'Due today' : `${deadlineDays}d left`}
          </span>
          <span className="flex items-center gap-1">
            <Banknote className="h-3 w-3" />
            {timeAgo(request.createdAt)}
          </span>
        </div>

        {showBidCta ? (
          <Link
            href={`/projecthub/requests/${request.id}?action=bid`}
            className="text-[12px] font-medium text-primary hover:underline flex items-center gap-0.5"
          >
            Submit bid <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        ) : (
          <Link
            href={`/projecthub/requests/${request.id}`}
            className="text-[12px] text-muted-foreground hover:text-primary flex items-center gap-0.5 transition-colors"
          >
            View <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>
    </div>
  )
}
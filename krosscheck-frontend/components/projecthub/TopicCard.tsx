'use client'

import Link from 'next/link'
import { TrendingUp, Layers, BookOpen, Code2, ChevronRight } from 'lucide-react'
import { CategoryBadge } from './CategoryBadge'
import { cn } from '@/lib/utils'
import type { HubTopic } from '@/types/projecthub'

const ICON_MAP = { ACADEMIC: BookOpen, PRACTICAL: Code2, HYBRID: Layers }
const ICON_BG = { ACADEMIC: 'bg-blue-50 text-blue-500', PRACTICAL: 'bg-emerald-50 text-emerald-500', HYBRID: 'bg-amber-50 text-amber-500' }
const DIFFICULTY_COLORS = {
  BEGINNER: 'text-emerald-600 bg-emerald-50 border-emerald-200',
  INTERMEDIATE: 'text-amber-600 bg-amber-50 border-amber-200',
  ADVANCED: 'text-rose-600 bg-rose-50 border-rose-200',
}

interface TopicCardProps {
  topic: HubTopic
  className?: string
}

export function TopicCard({ topic, className }: TopicCardProps) {
  const Icon = ICON_MAP[topic.category]

  return (
    <Link
      href={`/projecthub/topics/${topic.id}`}
      className={cn(
        'group flex flex-col rounded-xl border bg-card p-4',
        'hover:border-foreground/20 hover:shadow-sm transition-all duration-150',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg flex-shrink-0', ICON_BG[topic.category])}>
          <Icon className="h-4.5 w-4.5" />
        </div>
        <div className="flex items-center gap-1.5 flex-shrink-0">
          {topic.isTrending && (
            <span className="flex items-center gap-1 text-[10px] font-medium text-emerald-600 bg-emerald-50 border border-emerald-200 rounded-full px-2 py-0.5">
              <TrendingUp className="h-2.5 w-2.5" /> Trending
            </span>
          )}
          {topic.difficulty && (
            <span className={cn('text-[10px] font-medium border rounded-full px-2 py-0.5', DIFFICULTY_COLORS[topic.difficulty])}>
              {topic.difficulty.charAt(0) + topic.difficulty.slice(1).toLowerCase()}
            </span>
          )}
        </div>
      </div>

      <p className="text-[13px] font-medium text-foreground leading-snug line-clamp-2 mb-1.5 group-hover:text-primary transition-colors">
        {topic.title}
      </p>

      <div className="flex items-center gap-1.5 mb-3">
        <CategoryBadge category={topic.category} />
        {topic.institutionLevel && (
          <span className="text-[11px] text-muted-foreground">{topic.institutionLevel}</span>
        )}
      </div>

      {/* Tech stack */}
      {topic.techStack.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-3">
          {topic.techStack.slice(0, 3).map(t => (
            <span key={t} className="text-[10px] bg-muted text-muted-foreground rounded px-1.5 py-0.5">{t}</span>
          ))}
          {topic.techStack.length > 3 && (
            <span className="text-[10px] text-muted-foreground px-1">+{topic.techStack.length - 3}</span>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-auto pt-2.5 border-t border-border/60">
        <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
          <span>{topic._count?.projects ?? 0} projects</span>
          <span>{topic._count?.requests ?? 0} requests</span>
        </div>
        <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors" />
      </div>
    </Link>
  )
}
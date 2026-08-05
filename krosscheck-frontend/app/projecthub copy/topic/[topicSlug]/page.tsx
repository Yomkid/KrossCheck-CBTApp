import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  ChevronRight, TrendingUp, Lightbulb, ArrowRight,
  Package, Briefcase, BookOpen, Code2, Layers,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Separator } from '@/components/system/separator'
import { CategoryBadge } from '@/components/projecthub/CategoryBadge'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { MOCK_TOPICS, MOCK_PROJECTS, MOCK_REQUESTS } from '@/lib/api/mock-data'
import { cn } from '@/lib/utils/projecthub'

const CATEGORY_ICON = { ACADEMIC: BookOpen, PRACTICAL: Code2, HYBRID: Layers }
const CATEGORY_BG = { ACADEMIC: 'bg-blue-50', PRACTICAL: 'bg-emerald-50', HYBRID: 'bg-amber-50' }
const CATEGORY_ICON_COLOR = { ACADEMIC: 'text-blue-400', PRACTICAL: 'text-emerald-400', HYBRID: 'text-amber-400' }

const DIFFICULTY_CFG = {
  BEGINNER: { label: 'Beginner', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  INTERMEDIATE: { label: 'Intermediate', className: 'bg-amber-50 text-amber-700 border-amber-200' },
  ADVANCED: { label: 'Advanced', className: 'bg-rose-50 text-rose-700 border-rose-200' },
}

// Related topics (other trending ones)
const RELATED_TOPICS = MOCK_TOPICS.slice(0, 4)

async function getTopic(id: string) {
  return MOCK_TOPICS.find(t => t.id === id) ?? null
}

export default async function TopicDetailPage({ params }: { params: { id: string } }) {
  const topic = await getTopic(params.id)
  if (!topic) notFound()

  const Icon = CATEGORY_ICON[topic.category]
  // Projects linked to this topic (mock: just show all matching category)
  const linkedProjects = MOCK_PROJECTS
    .filter(p => p.category === topic.category && p.status === 'PUBLISHED')
    .slice(0, 3)

  // Open requests on this topic (mock: matching category)
  const linkedRequests = MOCK_REQUESTS
    .filter(r => r.category === topic.category && r.status === 'OPEN')
    .slice(0, 4)

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1 text-xs text-muted-foreground">
        <Link href="/projecthub" className="hover:text-foreground">Marketplace</Link>
        <ChevronRight className="h-3 w-3" />
        <Link href="/projecthub?tab=topics" className="hover:text-foreground">Topics</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-foreground line-clamp-1">{topic.title}</span>
      </nav>

      {/* Hero */}
      <div className={cn('rounded-2xl p-6 flex items-start gap-5', CATEGORY_BG[topic.category])}>
        <div className={cn(
          'flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-2xl bg-background/80 shadow-sm',
        )}>
          <Icon className={cn('h-7 w-7', CATEGORY_ICON_COLOR[topic.category])} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <CategoryBadge category={topic.category} size="md" />
            {topic.institutionLevel && (
              <span className="text-xs border rounded-full px-2.5 py-0.5 bg-background/70 text-muted-foreground">
                {topic.institutionLevel}
              </span>
            )}
            {topic.isTrending && (
              <span className="flex items-center gap-1 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-2.5 py-0.5">
                <TrendingUp className="h-3 w-3" /> Trending
              </span>
            )}
            {topic.difficulty && (
              <span className={cn('text-xs font-medium border rounded-full px-2.5 py-0.5', DIFFICULTY_CFG[topic.difficulty].className)}>
                {DIFFICULTY_CFG[topic.difficulty].label}
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-foreground leading-snug mb-2">{topic.title}</h1>
          {topic.description && (
            <p className="text-sm text-muted-foreground leading-relaxed">{topic.description}</p>
          )}
          <div className="flex items-center gap-4 mt-3 text-xs text-muted-foreground">
            <span>{topic._count?.projects ?? 0} project{topic._count?.projects !== 1 ? 's' : ''} available</span>
            <span>{topic._count?.requests ?? 0} open request{topic._count?.requests !== 1 ? 's' : ''}</span>
            <span>{topic.viewCount.toLocaleString()} views</span>
          </div>
        </div>
      </div>

      {/* Tech stack */}
      {topic.techStack.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tech stack</p>
          <div className="flex flex-wrap gap-2">
            {topic.techStack.map(t => (
              <span key={t} className="rounded-lg border bg-muted px-3 py-1 text-xs font-medium text-muted-foreground">{t}</span>
            ))}
          </div>
        </div>
      )}

      {/* Tags */}
      {topic.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {topic.tags.map(t => (
            <span key={t} className="rounded-full border px-2.5 py-0.5 text-xs text-muted-foreground">#{t}</span>
          ))}
        </div>
      )}

      {/* CTA banner */}
      <div className="rounded-xl border bg-primary/5 border-primary/20 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Lightbulb className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-foreground">Want this project done for you?</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Post a custom request and get proposals from verified creators within hours.
            </p>
          </div>
        </div>
        <Button asChild size="sm" className="flex-shrink-0">
          <Link href={`/projecthub/requests/new?topic=${encodeURIComponent(topic.title)}`}>
            Post a request <ArrowRight className="h-3.5 w-3.5 ml-1.5" />
          </Link>
        </Button>
      </div>

      <Separator />

      {/* Available projects */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Available projects <span className="text-muted-foreground font-normal">({linkedProjects.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">Ready-made — buy instantly and download</p>
          </div>
          {linkedProjects.length > 3 && (
            <Link
              href={`/projecthub?tab=store&category=${topic.category}`}
              className="text-xs text-primary hover:underline flex items-center gap-0.5"
            >
              See all <ChevronRight className="h-3 w-3" />
            </Link>
          )}
        </div>

        {linkedProjects.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No projects yet for this topic"
            description="Be the first creator to list a project on this topic."
            action={
              <Button asChild variant="outline" size="sm">
                <Link href="/projecthub/listings/new">Create a listing</Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {linkedProjects.map(p => <ProjectCard key={p.id} project={p} />)}
          </div>
        )}
      </section>

      <Separator />

      {/* Open requests */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-foreground">
              Open requests <span className="text-muted-foreground font-normal">({linkedRequests.length})</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">Buyers waiting for creators to bid on this topic</p>
          </div>
          <Link
            href="/projecthub/requests/feed"
            className="text-xs text-primary hover:underline flex items-center gap-0.5"
          >
            View job feed <ChevronRight className="h-3 w-3" />
          </Link>
        </div>

        {linkedRequests.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No open requests for this topic"
            description="Post a request if you need this project done."
            action={
              <Button asChild size="sm">
                <Link href={`/projecthub/requests/new?topic=${encodeURIComponent(topic.title)}`}>
                  Post a request
                </Link>
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {linkedRequests.map(r => <RequestCard key={r.id} request={r} showBidCta />)}
          </div>
        )}
      </section>

      <Separator />

      {/* Related topics */}
      <section className="space-y-4">
        <h2 className="text-sm font-semibold text-foreground">Related topics</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {RELATED_TOPICS.filter(t => t.id !== topic.id).slice(0, 4).map(t => {
            const RelIcon = CATEGORY_ICON[t.category]
            return (
              <Link
                key={t.id}
                href={`/projecthub/topics/${t.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card p-3.5 hover:border-foreground/20 transition-colors group"
              >
                <div className={cn('flex h-9 w-9 items-center justify-center rounded-lg flex-shrink-0', CATEGORY_BG[t.category])}>
                  <RelIcon className={cn('h-4 w-4', CATEGORY_ICON_COLOR[t.category])} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-medium text-foreground line-clamp-1 group-hover:text-primary transition-colors">
                    {t.title}
                  </p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">
                    {t._count?.projects ?? 0} projects · {t._count?.requests ?? 0} requests
                  </p>
                </div>
                <ChevronRight className="h-3.5 w-3.5 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
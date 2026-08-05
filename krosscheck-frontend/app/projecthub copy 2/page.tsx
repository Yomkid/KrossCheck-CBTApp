import { Suspense } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  Zap,
  ShieldCheck,
  ArrowRight,
  Loader2,
} from 'lucide-react'
import { MarketplaceTabs } from '@/components/projecthub/MarketplaceTabs'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { TopicCard } from '@/components/projecthub/TopicCard'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { Button } from '@/components/ui/button'
import { MOCK_PROJECTS, MOCK_TOPICS, MOCK_REQUESTS } from '@/lib/api/mock-data'
import type { MarketplaceTab, ProjectType } from '@/types/1projecthub'
import { projecthubService } from '@/lib/services/projecthub.service'

interface PageProps {
  searchParams: {
    tab?: string
    category?: string
    level?: string
    search?: string
    sort?: string
    budget?: string
    page?: string
  }
}

function resolveTab(tab?: string): MarketplaceTab {
  if (tab === 'topics' || tab === 'requests') return tab
  return 'store'
}

// Simulated data fetching — replace with real API calls
async function getProjects(params: PageProps['searchParams']) {
  let items = [...MOCK_PROJECTS]
  if (params.category && params.category !== 'ALL') {
    items = items.filter(p => p.category === params.category)
  }
  if (params.level) {
    items = items.filter(p => p.institutionLevel === params.level)
  }
  if (params.search) {
    const q = params.search.toLowerCase()
    items = items.filter(p =>
      p.title.toLowerCase().includes(q) ||
      p.tags.some(t => t.toLowerCase().includes(q)) ||
      p.techStack.some(t => t.toLowerCase().includes(q)),
    )
  }
  const sort = params.sort ?? 'createdAt_desc'
  if (sort === 'price_asc') items.sort((a, b) => a.price - b.price)
  else if (sort === 'price_desc') items.sort((a, b) => b.price - a.price)
  else if (sort === 'rating_desc') items.sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0))
  else if (sort === 'sales_desc') items.sort((a, b) => b.totalSales - a.totalSales)
  else items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  return items
}

async function getTopics(params: PageProps['searchParams']) {
  let items = [...MOCK_TOPICS]
  if (params.category && params.category !== 'ALL') {
    items = items.filter(t => t.category === params.category)
  }
  if (params.search) {
    const q = params.search.toLowerCase()
    items = items.filter(t =>
      t.title.toLowerCase().includes(q) ||
      t.tags.some(tag => tag.toLowerCase().includes(q)),
    )
  }
  return items
}

async function getRequests(params: PageProps['searchParams']) {
  let items = [...MOCK_REQUESTS]
  if (params.category && params.category !== 'ALL') {
    items = items.filter(r => r.category === params.category)
  }
  if (params.search) {
    const q = params.search.toLowerCase()
    items = items.filter(r => r.title.toLowerCase().includes(q) || r.description.toLowerCase().includes(q))
  }
  if (params.budget === 'under10k') items = items.filter(r => r.budget < 10000)
  else if (params.budget === '10k_30k') items = items.filter(r => r.budget >= 10000 && r.budget <= 30000)
  else if (params.budget === 'above30k') items = items.filter(r => r.budget > 30000)
  return items
}

export default async function MarketplacePage({ searchParams }: PageProps) {
  const tab = resolveTab(searchParams.tab)

  const [projects, topics, requests] = await Promise.all([
    tab === 'store' ? getProjects(searchParams) : Promise.resolve([]),
    tab === 'topics' ? getTopics(searchParams) : Promise.resolve([]),
    tab === 'requests' ? getRequests(searchParams) : Promise.resolve([]),
  ])

  const featured = projects.filter(p => p.isFeatured)
  const recent = projects.filter(p => !p.isFeatured)

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/90 to-primary p-6 text-primary-foreground">
        <div className="relative z-10 max-w-xl">
          <div className="flex items-center gap-2 mb-3">
            <Zap className="h-4 w-4" />
            <span className="text-xs font-medium opacity-80">KrossCheck ProjectHub</span>
          </div>
          <h1 className="text-2xl font-bold leading-tight mb-2">
            Academic & software projects,<br />built and delivered by experts
          </h1>
          <p className="text-sm opacity-80 mb-5">
            Buy ready-made projects, discover topic ideas, or post a request and get bids from verified creators.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="?tab=store"
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-primary px-4 py-2 text-sm font-medium hover:bg-white/90 transition-colors"
            >
              Browse projects <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <Link
              href="/projecthub/requests/new"
              className="inline-flex items-center gap-1.5 rounded-lg bg-primary-foreground/10 border border-primary-foreground/20 px-4 py-2 text-sm font-medium hover:bg-primary-foreground/20 transition-colors"
            >
              Post a request
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden xl:flex gap-6">
          {[
            { label: 'Projects', value: '400+' },
            { label: 'Verified creators', value: '120+' },
            { label: 'Completed orders', value: '1.2k' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs opacity-70">{s.label}</p>
            </div>
          ))}
        </div>

        {/* Trust badges */}
        <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-primary-foreground/20">
          {[
            { icon: ShieldCheck, label: 'Escrow protection' },
            { icon: TrendingUp, label: 'Verified creators only' },
            { icon: Zap, label: 'Instant delivery on store projects' },
          ].map(b => (
            <div key={b.label} className="flex items-center gap-1.5 text-xs opacity-80">
              <b.icon className="h-3.5 w-3.5" />
              {b.label}
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <Suspense>
          <MarketplaceTabs activeTab={tab} />
        </Suspense>

        {tab === 'requests' && (
          <Link
            href="/projecthub/requests/new"
            className="inline-flex items-center gap-1.5 self-start rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
          >
            Post a request
          </Link>
        )}
      </div>

      {/* Filters */}
      <Suspense>
        <MarketplaceFilters tab={tab} />
      </Suspense>

      {/* ── STORE TAB ── */}
      {tab === 'store' && (
        <div className="space-y-8">
          {featured.length > 0 && !searchParams.search && !searchParams.category && !searchParams.level && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-foreground">⭐ Featured projects</h2>
                  <p className="text-xs text-muted-foreground">Hand-picked top quality work</p>
                </div>
                <Link href="?tab=store&sort=rating_desc" className="text-xs text-primary hover:underline flex items-center gap-0.5">
                  See all <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {featured.map(p => <ProjectCard key={p.id} project={p} />)}
              </div>
            </section>
          )}

          <section>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-sm font-semibold text-foreground">
                  {searchParams.search || searchParams.category || searchParams.level
                    ? `Results (${projects.length})`
                    : 'All projects'}
                </h2>
                {!searchParams.search && (
                  <p className="text-xs text-muted-foreground">{projects.length} projects available</p>
                )}
              </div>
            </div>

            {projects.length === 0 ? (
              <EmptyState
                icon={ShieldCheck}
                title="No projects found"
                description="Try adjusting your filters or search term."
                action={
                  <Link href="?tab=store">
                    <Button variant="outline" size="sm">Clear filters</Button>
                  </Link>
                }
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {(searchParams.search || searchParams.category || searchParams.level ? projects : recent).map(p => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* ── TOPICS TAB ── */}
      {tab === 'topics' && (
        <div className="space-y-6">
          {!searchParams.search && !searchParams.category && (
            <div className="rounded-xl border bg-muted/40 p-4 flex items-start gap-3">
              <TrendingUp className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-foreground mb-0.5">How topic ideas work</p>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  These are project titles and ideas — not completed work. Each topic shows available
                  ready-made projects and open requests. Click any topic to see what's available or post a custom request.
                </p>
              </div>
            </div>
          )}

          {topics.length === 0 ? (
            <EmptyState
              icon={TrendingUp}
              title="No topics found"
              description="Try a different search term or category."
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {topics.map(t => <TopicCard key={t.id} topic={t} />)}
            </div>
          )}
        </div>
      )}

      {/* ── REQUESTS TAB ── */}
      {tab === 'requests' && (
        <div className="space-y-4">
          {!searchParams.search && (
            <div className="rounded-xl border bg-amber-50 border-amber-200 p-4 flex items-start gap-3">
              <ShieldCheck className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium text-amber-800 mb-0.5">Verified creators only</p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Only verified creators can submit bids on open requests.{' '}
                  <Link href="/projecthub/creator/verify" className="underline font-medium">
                    Apply for verification →
                  </Link>
                </p>
              </div>
            </div>
          )}

          {requests.length === 0 ? (
            <EmptyState
              icon={Zap}
              title="No open requests"
              description="No requests match your filters. Try adjusting your search."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {requests.map(r => (
                <RequestCard key={r.id} request={r} showBidCta />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
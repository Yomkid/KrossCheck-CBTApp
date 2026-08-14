// /src/app/projecthub/page.tsx

import { Suspense } from 'react'
import Link from 'next/link'
import {
  TrendingUp,
  Zap,
  ShieldCheck,
  ArrowRight,
} from 'lucide-react'
import { MarketplaceTabs } from '@/components/projecthub/MarketplaceTabs'
import { MarketplaceFilters } from '@/components/projecthub/MarketplaceFilters'
import { ProjectCard } from '@/components/projecthub/ProjectCard'
import { TopicCard } from '@/components/projecthub/TopicCard'
import { RequestCard } from '@/components/projecthub/RequestCard'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { Button } from '@/components/ui/button'
import { projecthubService } from '@/lib/services/projecthub.service'
// ✅ Import types from the correct location for the components
import type { HubProject, HubRequest, HubTopic } from '@/types/projecthub'
import type { MarketplaceTab } from '@/types/projecthub'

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

async function getProjects(params: PageProps['searchParams']): Promise<HubProject[]> {
  try {
    const sortMap: Record<string, { sortBy?: 'price' | 'rating' | 'sales' | 'createdAt'; sortOrder?: 'asc' | 'desc' }> = {
      'createdAt_desc': { sortBy: 'createdAt', sortOrder: 'desc' },
      'price_asc': { sortBy: 'price', sortOrder: 'asc' },
      'price_desc': { sortBy: 'price', sortOrder: 'desc' },
      'rating_desc': { sortBy: 'rating', sortOrder: 'desc' },
      'sales_desc': { sortBy: 'sales', sortOrder: 'desc' },
    }

    const sortConfig = sortMap[params.sort || 'createdAt_desc'] || { sortBy: 'createdAt', sortOrder: 'desc' }

    const response = await projecthubService.projects.list({
      search: params.search,
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      institutionLevel: params.level || undefined,
      ...sortConfig,
      page: parseInt(params.page || '1'),
      limit: 12,
      status: 'PUBLISHED',
    })

    // ✅ Cast the response items to the expected type
    return response.items as HubProject[]
  } catch (error) {
    console.error('Failed to fetch projects:', error)
    return []
  }
}

async function getTopics(params: PageProps['searchParams']): Promise<HubTopic[]> {
  try {
    const response = await projecthubService.topics.list({
      search: params.search,
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      page: parseInt(params.page || '1'),
      limit: 12,
    })
    return response.items as HubTopic[]
  } catch (error) {
    console.error('Failed to fetch topics:', error)
    return []
  }
}

async function getRequests(params: PageProps['searchParams']): Promise<HubRequest[]> {
  try {
    let minBudget: number | undefined
    let maxBudget: number | undefined

    if (params.budget === 'under10k') {
      maxBudget = 9999
    } else if (params.budget === '10k_30k') {
      minBudget = 10000
      maxBudget = 30000
    } else if (params.budget === 'above30k') {
      minBudget = 30001
    }

    const response = await projecthubService.requests.feed({
      search: params.search,
      category: params.category && params.category !== 'ALL' ? params.category as any : undefined,
      minBudget,
      maxBudget,
      page: parseInt(params.page || '1'),
      limit: 12,
    })
    return response.items as HubRequest[]
  } catch (error) {
    console.error('Failed to fetch requests:', error)
    return []
  }
}

export default async function MarketplacePage({ searchParams }: PageProps) {
  const tab = resolveTab(searchParams.tab)
  const [projects, topics, requests] = await Promise.all([
    tab === 'store' ? getProjects(searchParams) : Promise.resolve([]),
    tab === 'topics' ? getTopics(searchParams) : Promise.resolve([]),
    tab === 'requests' ? getRequests(searchParams) : Promise.resolve([]),
  ])

  const featured = projects.filter(p => p.isFeatured)
  const nonFeatured = projects.filter(p => !p.isFeatured)

  return (
    <div className="">
      {/* Hero Banner */}
<div className="relative -mx-4 -mt-6 mb-6 overflow-hidden bg-blue-50 px-4 py-8 text-blue-950 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">        <div className="relative z-10 max-w-xl">
          <h1 className="text-2xl font-bold leading-tight mb-2">
            Academic & software projects,<br />built and delivered by experts
          </h1>
          <p className="text-sm text-blue-800/80 mb-5">
            Access reference projects, research materials, software source code, templates, and educational resources to guide your own work.
          </p>
        </div>

        {/* <div className="absolute right-6 top-1/2 -translate-y-1/2 hidden xl:flex gap-6">
          {[
            { label: 'Projects', value: projects.length > 0 ? `${projects.length}+` : '...' },
            { label: 'Verified creators', value: '...' },
            { label: 'Completed orders', value: '...' },
          ].map(s => (
            <div key={s.label} className="text-center">
              <p className="text-2xl font-bold">{s.value}</p>
              <p className="text-xs text-blue-800/70">{s.label}</p>
            </div>
          ))}
        </div> */}
      </div>
      <div className="space-y-6">


        {/* Tabs & Filters */}
        <div className="border p-4 rounded-lg bg-white">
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

          <Suspense>
            <MarketplaceFilters tab={tab} />
          </Suspense>
        </div>

        {/* ── STORE TAB ── */}
        {tab === 'store' && (
          <div className="space-y-8">
            {featured.length > 0 && !searchParams.search && !searchParams.category && !searchParams.level && (
              <section>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Featured projects</h2>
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
                      : 'Projects'}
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
                  {(searchParams.search || searchParams.category || searchParams.level ? projects : nonFeatured).map(p => (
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
    </div>
  )
}
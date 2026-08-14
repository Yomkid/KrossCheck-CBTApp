// /src/app/projecthub/listings/page.tsx

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Package, Sparkles, Eye, Pencil } from 'lucide-react'
import { Button } from '@/components/system/button'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { FeatureProjectDialog } from '@/components/projecthub/FeatureProjectDialog'
import { projecthubService } from '@/lib/services/projecthub.service'
import { formatCurrency } from '@/lib/utils/projecthub'
import type { HubProject, HubPublicSettings } from '@/lib/services/projecthub.service'

export default function MyListingsPage() {
  const [listings, setListings] = useState<HubProject[]>([])
  const [settings, setSettings] = useState<HubPublicSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [featuringProject, setFeaturingProject] = useState<HubProject | null>(null)

  const fetchData = () => {
    setLoading(true)
    Promise.all([
      projecthubService.projects.getMine(),
      projecthubService.publicSettings.get(),
    ])
      .then(([listingsData, settingsData]) => {
        setListings(listingsData)
        setSettings(settingsData)
      })
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    fetchData()
  }, [])

  const togglePublish = async (project: HubProject) => {
    await projecthubService.projects.publish(project.id, project.status !== 'PUBLISHED')
    fetchData()
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-4xl pb-10">
      <div className="mb-5 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">My listings</h1>
        <Button asChild className="rounded-full">
          <Link href="/projecthub/listings/new">New listing</Link>
        </Button>
      </div>

      {listings.length === 0 ? (
        <EmptyState icon={Package} title="No listings yet" description="Publish a project to start selling." />
      ) : (
        <div className="space-y-3">
          {listings.map((project) => (
            <div key={project.id} className="flex items-center gap-4 rounded-xl border bg-card p-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="truncate text-sm font-semibold text-foreground">{project.title}</p>
                  {project.isFeatured && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-700">
                      <Sparkles className="h-3 w-3" /> Featured
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-muted-foreground">
                  <span>{formatCurrency(project.price)}</span>
                  <span>·</span>
                  <span>{project.status}</span>
                  <span>·</span>
                  <span>{project.totalSales} sales</span>
                </div>
              </div>

              <div className="flex flex-shrink-0 items-center gap-1.5">
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/projects/project/${project.id}`}>
                    <Eye className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/projecthub/listings/${project.id}/edit`}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                {project.status === 'PUBLISHED' && !project.isFeatured && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setFeaturingProject(project)}
                    className="text-amber-600"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                  </Button>
                )}
                <Button
                  variant={project.status === 'PUBLISHED' ? 'outline' : 'default'}
                  size="sm"
                  onClick={() => togglePublish(project)}
                >
                  {project.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {featuringProject && settings && (
        <FeatureProjectDialog
          projectId={featuringProject.id}
          projectTitle={featuringProject.title}
          pricePerDay={settings.featuredListingPricePerDay}
          maxDays={settings.maxFeaturedDurationDays}
          onClose={() => setFeaturingProject(null)}
          onSuccess={fetchData}
        />
      )}
    </div>
  )
}
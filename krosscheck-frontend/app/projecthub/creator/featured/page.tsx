// /src/app/projecthub/creator/featured/page.tsx

'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Loader2, Sparkles } from 'lucide-react'
import { EmptyState } from '@/components/projecthub/EmptyState'
import { projecthubService } from '@/lib/services/projecthub.service'
import { formatCurrency, timeAgo } from '@/lib/utils/projecthub'
import type { HubFeaturedPlacement } from '@/lib/services/projecthub.service'

export default function MyFeaturedPage() {
  const [placements, setPlacements] = useState<HubFeaturedPlacement[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    projecthubService.featured.getMine().then(setPlacements).finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-2xl pb-10">
      <h1 className="text-2xl font-bold text-foreground">Featured listings</h1>
      <p className="mt-1 text-sm text-muted-foreground">History of your paid and credit-based boosts</p>

      {placements.length === 0 ? (
        <div className="mt-6">
          <EmptyState icon={Sparkles} title="No featured placements yet" description="Boost a listing from My Listings." />
        </div>
      ) : (
        <div className="mt-6 space-y-2.5">
          {placements.map((p) => {
            const isActive = new Date(p.expiresAt) > new Date()
            return (
              <div key={p.id} className="flex items-center justify-between rounded-xl border bg-card p-4">
                <div>
                  <Link href={`/projects/project/${p.projectId}`} className="text-sm font-medium text-foreground hover:text-primary">
                    {p.project?.title ?? 'Project'}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    {p.source === 'SUBSCRIPTION_CREDIT' ? 'Used free credit' : formatCurrency(p.amountPaid)} · Started {timeAgo(p.startedAt)}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                    isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isActive ? 'Active' : 'Expired'}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
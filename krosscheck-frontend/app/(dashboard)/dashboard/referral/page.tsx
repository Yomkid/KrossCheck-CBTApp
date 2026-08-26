'use client'

import { useEffect, useState } from 'react'
import { referralService } from '@/lib/services/referral.service'
import type { ReferralLink, ReferralEarningsResponse } from '@/types/referral'
import { ReferralLinkCard } from '@/components/referral/ReferralLinkCard'
import { EarningsStats } from '@/components/referral/EarningsStats'
import { EarningsTable } from '@/components/referral/EarningsTable'

export default function ReferralsPage() {
  const [link, setLink] = useState<ReferralLink | null>(null)
  const [earnings, setEarnings] = useState<ReferralEarningsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const [linkRes, earningsRes] = await Promise.all([
          referralService.getMyLink(),
          referralService.getMyEarnings(),
        ])
        setLink(linkRes)
        setEarnings(earningsRes)
      } catch (err) {
        console.error('Failed to load referral data:', err)
        setError('Failed to load referral data. Please try again.')
      } finally {
        setIsLoading(false)
      }
    }
    load()
  }, [])

  if (isLoading) return <ReferralsSkeleton />
  if (error) return <p className="p-6 text-sm text-red-600">{error}</p>
  if (!link || !earnings) return null

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Refer & Earn</h1>
        <p className="text-muted-foreground">
          Share your link and earn commission whenever someone you refer pays for any KrossCheck service.
        </p>
      </div>

      <ReferralLinkCard referralCode={link.referralCode} link={link.link} />
      <EarningsStats totalEarned={earnings.totalEarned} count={earnings.earnings.length} />
      <EarningsTable earnings={earnings.earnings} />
    </div>
  )
}

function ReferralsSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="h-7 w-48 animate-pulse rounded bg-muted" />
      <div className="h-20 animate-pulse rounded-lg border bg-muted/40" />
      <div className="grid grid-cols-2 gap-4">
        <div className="h-20 animate-pulse rounded-lg border bg-muted/40" />
        <div className="h-20 animate-pulse rounded-lg border bg-muted/40" />
      </div>
      <div className="h-48 animate-pulse rounded-lg border bg-muted/40" />
    </div>
  )
}
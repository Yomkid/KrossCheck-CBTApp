'use client'

import Link from 'next/link'
// Adjust to wherever your AuthContext actually lives.
import { useAuth } from '@/contexts/AuthContext'

export function ReferralPromoCard() {
  const { user } = useAuth()
  if (!user) return null

  return (
    <Link
      href="/dashboard/referral"
      className="block rounded-lg border bg-primary/5 p-4 transition hover:bg-primary/10"
    >
      <p className="font-medium">Refer & Earn</p>
      <p className="text-sm text-muted-foreground">
        Share KrossCheck with others and earn commission when they subscribe.
      </p>
    </Link>
  )
}
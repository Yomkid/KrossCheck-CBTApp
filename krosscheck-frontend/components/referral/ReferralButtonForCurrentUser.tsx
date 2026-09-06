'use client'

// Adjust to wherever your AuthContext actually lives.
import { useAuth } from '@/contexts/AuthContext'
import { ReferEarnButton } from '@/components/referral/ReferEarnButton'

/**
 * Drop this on any page you want to be "referable" — sector pages, course
 * pages, ProjectHub listings, etc. It sources the current user's referral
 * code from AuthContext automatically, so no prop-drilling is needed.
 * Renders nothing if the user isn't logged in yet.
 */
export function ReferralButtonForCurrentUser() {
  const { user } = useAuth()
  if (!user?.referralCode) return null

  return <ReferEarnButton referralCode={user.referralCode} />
}
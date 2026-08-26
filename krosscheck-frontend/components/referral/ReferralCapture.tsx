'use client'

import { useEffect } from 'react'
import { captureReferralCode } from '@/lib/referral-attribution'

/**
 * Mount this once, high in the tree (e.g. app/layout.tsx, next to <AuthProvider>).
 * It has no UI — it just captures ?ref= on first load of any page.
 */
export function ReferralCapture() {
  useEffect(() => {
    captureReferralCode()
  }, [])

  return null
}
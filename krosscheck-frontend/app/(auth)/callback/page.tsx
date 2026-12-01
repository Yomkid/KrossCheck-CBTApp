
'use client'

import { useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export default function AuthCallback() {
  const router = useRouter()
  const params = useSearchParams()
  const { refreshProfile } = useAuth()
  const processed = useRef(false)

  useEffect(() => {
    if (processed.current) return
    processed.current = true

    const completeLogin = async () => {
      const token = params.get('token')

      if (!token) {
        router.replace('/login?error=oauth_failed')
        return
      }

      try {
        // Use the same token key as normal email/password login.
        localStorage.setItem('auth_token', token)

        // Load the authenticated user's profile, organization and permissions.
        await refreshProfile()

        router.replace('/dashboard')
      } catch (error) {
        console.error('Google authentication failed:', error)
        localStorage.removeItem('auth_token')
        router.replace('/login?error=oauth_failed')
      }
    }

    completeLogin()
  }, [params, refreshProfile, router])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-600">Signing you in...</p>
    </div>
  )
}

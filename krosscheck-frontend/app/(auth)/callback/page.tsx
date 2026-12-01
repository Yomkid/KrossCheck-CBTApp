
'use client'

import { useEffect, useRef } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export default function AuthCallback() {
  const router = useRouter()
  const params = useSearchParams()
  const { completeOAuthLogin } = useAuth()
  const processed = useRef(false)

  useEffect(() => {
    if (processed.current) return
    processed.current = true

    const completeLogin = async () => {
      const token = params.get('token')

      if (!token) {
        sessionStorage.removeItem('oauth_return_to')
        router.replace('/login?error=oauth_failed')
        return
      }

      try {
        await completeOAuthLogin(token)

        const savedDestination =
          sessionStorage.getItem('oauth_return_to')

        sessionStorage.removeItem('oauth_return_to')

        const safeDestination =
          savedDestination &&
          savedDestination.startsWith('/') &&
          !savedDestination.startsWith('//') &&
          !savedDestination.includes('\\')
            ? savedDestination
            : '/dashboard'

        router.replace(safeDestination)
      } catch (error) {
        console.error('Google authentication failed:', error)

        sessionStorage.removeItem('oauth_return_to')

        router.replace('/login?error=oauth_failed')
      }
    }

    completeLogin()
  }, [params, router, completeOAuthLogin])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <p className="text-slate-600">Signing you in...</p>
    </div>
  )
}

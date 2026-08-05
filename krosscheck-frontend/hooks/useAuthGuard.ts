// /src/hooks/useAuthGuard.ts
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export function useAuthGuard(redirectTo: string = '/login') {
  const router = useRouter()
  const { user, isLoading } = useAuth()
  
  // User is authenticated if user exists and has an id
  const isAuthenticated = !!user?.id

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const redirect = encodeURIComponent(window.location.pathname)
      router.push(`${redirectTo}?redirect=${redirect}`)
    }
  }, [isAuthenticated, isLoading, redirectTo, router])

  return { isAuthenticated, isLoading, user }
}
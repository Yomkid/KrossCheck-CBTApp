
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/AuthContext'

export function useAuthGuard(redirectTo: string = '/login') {
  const router = useRouter()
  const { user, isLoading } = useAuth()

  const isAuthenticated = !!user?.id

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      const currentPath =
        window.location.pathname + window.location.search

      router.replace(
        `${redirectTo}?redirect=${encodeURIComponent(currentPath)}`
      )
    }
  }, [isAuthenticated, isLoading, redirectTo, router])

  return { isAuthenticated, isLoading, user }
}

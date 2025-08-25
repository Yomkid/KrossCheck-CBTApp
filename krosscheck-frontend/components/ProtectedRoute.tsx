// components/ProtectedRoute.tsx
'use client'

import { useAuth } from '@/contexts/AuthContext'
import { useRouter } from 'next/navigation'
import { useEffect } from 'react'

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  const router = useRouter()

  useEffect(() => {
    console.log('🛡️ ProtectedRoute check:')
    console.log('   isLoading:', isLoading)
    console.log('   user:', user ? user.email : 'null')
    
    if (!isLoading && !user) {
      console.log('❌ No user, redirecting to login...')
      sessionStorage.setItem('redirectUrl', window.location.pathname)
      router.push('/login')
    }
  }, [user, isLoading, router])

  if (isLoading) {
    console.log('⏳ ProtectedRoute loading...')
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  console.log('✅ ProtectedRoute allowing access for:', user?.email)
  return user ? <>{children}</> : null
}
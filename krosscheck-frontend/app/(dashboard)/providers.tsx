'use client'

import { AuthProvider } from '@/contexts/AuthContext'
import { Toaster } from '@/components/ui/toaster'
import { AuthDebug } from '@/components/AuthDebug'

export function DashboardProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      {children}
      {process.env.NODE_ENV === 'development' && <AuthDebug />}
      <Toaster />
    </AuthProvider>
  )
}
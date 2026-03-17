'use client'

import { AuthProvider } from '//@/contexts/AuthContext
@/contexts/AuthContext'
import { WalletProvider } from '@/contexts/WalletContext';
import { Toaster } from '@/components/ui/toaster'
import { AuthDebug } from '@/components/AuthDebug'

export function DashboardProviders({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <WalletProvider>
        {children}
        {process.env.NODE_ENV === 'development' && <AuthDebug />}
        <Toaster />
      </WalletProvider>
    </AuthProvider>
  )
}
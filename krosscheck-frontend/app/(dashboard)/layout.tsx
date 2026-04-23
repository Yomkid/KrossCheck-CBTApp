// app/(dashboard)/layout.tsx
'use client'

import { useState } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'
import { MobileSidebar } from '@/components/dashboard/mobile-sidebar'

// Create a client outside the component to avoid recreation
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 minute
      refetchOnWindowFocus: false,
    },
  },
})

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user } = useAuth()

  return (
    <QueryClientProvider client={queryClient}>
      <ProtectedRoute>
        <div className="min-h-screen bg-slate-50">
          {/* Mobile Sidebar */}
          <MobileSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

          {/* Desktop Sidebar */}
          <DashboardSidebar />

          {/* Main Content */}
          <div className="lg:pl-72">
            <DashboardHeader onMenuClick={() => setSidebarOpen(true)} user={user} />

            <main className="py-0">
              {/* Remove horizontal padding here - let pages control their own padding */}
              <div className="">{children}</div>
            </main>
          </div>
        </div>
      </ProtectedRoute>
    </QueryClientProvider>
  )
}
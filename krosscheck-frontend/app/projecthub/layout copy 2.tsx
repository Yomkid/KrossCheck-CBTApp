// /src/app/projecthub/layout.tsx

'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'
import { MobileSidebar } from '@/components/dashboard/mobile-sidebar'
import Link from 'next/link'
import { Briefcase, Layers, User } from 'lucide-react'
import { Button } from '@/components/system/button'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
})

// ✅ Public paths that don't require authentication
const PUBLIC_PATHS = [
  '/projecthub',
  '/projecthub/projects',
  '/projecthub/creators',
  '/projecthub/topics',
  '/projecthub/requests/feed',
]

// ✅ Check if current path is public
function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(path => pathname === path || pathname.startsWith(path + '/'))
}

export default function ProjectHubLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, isLoading } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  
  // ✅ If it's a public path, render without dashboard
  if (isPublicPath(pathname)) {
    return (
      <QueryClientProvider client={queryClient}>
        <div className="min-h-screen bg-slate-50">
          {/* Simple header for public pages */}
          <PublicHeader />
          <main className="container mx-auto px-4 py-6 max-w-7xl">
            {children}
          </main>
        </div>
      </QueryClientProvider>
    )
  }
  
  // ✅ Private pages - use dashboard layout with auth
  return (
    <QueryClientProvider client={queryClient}>
      <ProtectedRoute>
        <div className="min-h-screen bg-slate-50">
          <MobileSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <DashboardSidebar />
          <div className="lg:pl-72">
            <DashboardHeader onMenuClick={() => setSidebarOpen(true)} user={user} />
            <main className="py-0">
              <div className="">{children}</div>
            </main>
          </div>
        </div>
      </ProtectedRoute>
    </QueryClientProvider>
  )
}

// ✅ Simple public header component
function PublicHeader() {
  return (
    <header className="border-b bg-white sticky top-0 z-50">
      <div className="container mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/projecthub" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
            <Layers className="h-4 w-4 text-white" />
          </div>
          <span className="font-semibold text-lg">ProjectHub</span>
          <span className="text-xs text-slate-400">by KrossCheck</span>
        </Link>
        
        <div className="flex items-center gap-4">
          <Link href="/projecthub?tab=store" className="text-sm text-slate-600 hover:text-slate-900">
            Browse
          </Link>
          <Link href="/projecthub/requests/feed" className="text-sm text-slate-600 hover:text-slate-900">
            Jobs
          </Link>
          <Button asChild variant="outline" size="sm">
            <Link href="/login?redirect=/projecthub">
              <User className="h-4 w-4 mr-2" />
              Sign in
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/projecthub/requests/new">
              <Briefcase className="h-4 w-4 mr-2" />
              Post request
            </Link>
          </Button>
        </div>
      </div>
    </header>
  )
}
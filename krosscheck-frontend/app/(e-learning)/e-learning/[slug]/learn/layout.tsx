// app/(dashboard)/layout.tsx
'use client'

import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import ProtectedRoute from '@/components/ProtectedRoute'
import { Navbar } from '@/components/landing/Navbar'
import { Footer } from '@/components/landing/Footer'
import { DashboardSidebar } from '@/components/dashboard/sidebar'
import { DashboardHeader } from '@/components/dashboard/header'
import { MobileSidebar } from '@/components/dashboard/mobile-sidebar'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { user } = useAuth()

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-slate-50">
        {/* Mobile Sidebar */}
        {/* <MobileSidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} /> */}

        {/* Desktop Sidebar */}
        {/* <DashboardSidebar /> */}

        {/* Main Content */}
        {/* <div className="lg:pl-72"> */}
        {/* <DashboardHeader onMenuClick={() => setSidebarOpen(true)} user={user} /> */}
        {/* Header */}
        {/* <Navbar /> */}
        <main className="py-0">
          {/* Remove horizontal padding here - let pages control their own padding */}
          <div className="">{children}</div>
        </main>
        {/* <Footer /> */}
        {/* </div> */}
      </div>
    </ProtectedRoute>
  )
}
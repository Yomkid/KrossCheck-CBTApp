'use client'

import { useState } from 'react'
import {
QueryClient,
QueryClientProvider,
} from '@tanstack/react-query'

import { Header } from '@/components/projecthub/Header'
import { NavHeader } from '@/components/projecthub/NavHeader'

const queryClient = new QueryClient({
defaultOptions: {
queries: {
staleTime: 60 * 1000,
refetchOnWindowFocus: false,
},
},
})

export default function ProjectHubLayout({
children,
}: {
children: React.ReactNode
}) {
const [menuOpen, setMenuOpen] = useState(false)

return ( 
<QueryClientProvider client={queryClient}> 
  <div className="min-h-screen w-full bg-slate-200">


    {/* =========================================
        PROJECTHUB SHELL
    ========================================== */}
    <div className="w-full px-0 lg:px-24">

      <div className="w-full overflow-hidden bg-white shadow-sm">

        {/* Header */}
        <Header
          onMenuClick={() => setMenuOpen(true)}
        />

        {/* Desktop Navigation + Mobile Drawer */}
        <NavHeader
          isOpen={menuOpen}
          onClose={() => setMenuOpen(false)}
        />

        {/* Main Content */}
        <main className="min-h-screen w-full">

          {/* IMPORTANT:
              This padding applies to normal content.
              The hero will cancel it with -mx.
          */}
          <div className="px-4 py-6 sm:px-6 lg:px-8">

            {children}

          </div>

        </main>

      </div>

    </div>

  </div>
</QueryClientProvider>
)
}

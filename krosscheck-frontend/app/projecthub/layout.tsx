'use client'

import { useState } from 'react'
import {
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'

import { Header } from '@/components/projecthub/Header'
import { NavHeader } from '@/components/projecthub/NavHeader'
import { MessageSquare } from 'lucide-react'
import FeedbackFormModal from '@/components/dashboard/FeedbackFormModal'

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
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)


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

        
              <button
                onClick={e => { e.preventDefault(); setIsFeedbackModalOpen(true) }}
                className="sticky bg-blue-600 right-0 bottom-0 space-y-1 group flex justify-center items-center gap-x-3 rounded-md p-2 text-sm font-medium transition-colors text-slate-700 hover:bg-slate-100 hover:text-blue-600"
              >
                <MessageSquare className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                <span className="truncate">Give Feedback</span>
              </button>


        <FeedbackFormModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />

      </div>
    </QueryClientProvider>
  )
}

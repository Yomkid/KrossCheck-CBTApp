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

          <div className="w-full overflow-hidden bg-white shadow-lg">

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


        {/* Floating Feedback Button - Left Side */}
        <div className="fixed bottom-8 left-8 z-50">
          <button
            onClick={() => setIsFeedbackModalOpen(true)}
            className="group flex items-center gap-3 rounded-full bg-blue-600 px-5 py-3 text-sm font-medium text-white shadow-lg transition-all duration-300 hover:bg-blue-700 hover:shadow-xl hover:scale-105 active:scale-95"
            aria-label="Give Feedback"
          >
            <MessageSquare className="h-5 w-5 transition-transform duration-300 group-hover:rotate-12" />
            <span className="hidden sm:inline">Give Feedback</span>
          </button>
        </div>


        <FeedbackFormModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />

      </div>
    </QueryClientProvider>
  )
}

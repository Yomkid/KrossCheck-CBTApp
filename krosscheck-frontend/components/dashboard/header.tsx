// components/dashboard/header.tsx
'use client'

import { Bell, Search, Menu, X, Home, BookOpen, BarChart3 } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { UserMenu } from '@/components/dashboard/user-menu'
import NotificationBell from '@/components/dashboard/NotificationBell'
import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { usePathname } from 'next/navigation'
import { Icons } from '@/components/icons'

// Define the user shape that DashboardHeader needs
interface DashboardHeaderProps {
  onMenuClick: () => void
  user: {
    id: string
    email: string
    firstName: string | null
    lastName: string | null
    avatar?: string | null
  } | null
}

export function DashboardHeader({ onMenuClick, user }: DashboardHeaderProps) {
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const pathname = usePathname()

  // Helper function to get display name safely
  const getDisplayName = () => {
    if (!user) return 'Guest'
    
    const firstName = user.firstName || ''
    const lastName = user.lastName || ''
    const fullName = [firstName, lastName].filter(Boolean).join(' ')
    
    return fullName || user.email || 'User'
  }

  // Helper function to get initials safely
  const getInitials = () => {
    if (!user) return '?'
    
    const first = user.firstName?.[0] || ''
    const last = user.lastName?.[0] || ''
    const initials = (first + last).toUpperCase()
    
    return initials || user.email?.[0]?.toUpperCase() || '?'
  }

  // Get current page title for breadcrumb
  const getPageTitle = () => {
    const path = pathname.split('/').pop()
    if (path === 'dashboard') return 'Home'
    if (path === 'exams') return 'Exams'
    if (path === 'courses') return 'Courses'
    if (path === 'analytics') return 'Analytics'
    return ''
  }

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isSearchOpen) {
        setIsSearchOpen(false)
        setSearchQuery('')
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isSearchOpen])

  return (
    <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm shadow-black/5">
      {/* Top Bar */}
      <div className="flex h-16 items-center gap-x-4 px-4 sm:px-6 lg:px-8">
        {/* Mobile menu button */}
        <Button
          variant="ghost"
          className="-m-2.5 p-2.5 lg:hidden hover:bg-white/20 rounded-xl transition-all duration-200"
          onClick={onMenuClick}
        >
          <Menu className="h-6 w-6" />
        </Button>
    
        <Link href="/dashboard" className="-m-2.5 p-2.5 lg:hidden transition-all duration-200">
          <Icons.logoIcon />
        </Link>

        {/* Breadcrumbs for Desktop */}
        <div className="hidden lg:flex items-center gap-x-2 text-sm">
          <Home className="h-4 w-4 text-slate-400" />
          <span className="text-slate-400">/</span>
          <span className="text-slate-600 font-medium capitalize">{getPageTitle()}</span>
        </div>

        {/* Mobile Title */}
        <div className="lg:hidden">
          <h1 className="text-lg font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent">
            {getPageTitle()}
          </h1>
        </div>

        {/* Search - Desktop */}
        <div className="hidden lg:flex flex-1 justify-center max-w-md">
          <div className="relative w-full">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <Input
              type="text"
              placeholder="Search anything..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-3 py-2 h-9 border-white/30 bg-white/50 backdrop-blur-sm focus:bg-white/80 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all duration-200 rounded-xl text-sm"
            />
          </div>
        </div>

        {/* Search - Mobile Overlay */}
        <AnimatePresence>
          {isSearchOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 lg:hidden"
              onClick={() => setIsSearchOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="bg-white/95 backdrop-blur-xl border-b border-white/20 p-4 mx-4 mt-20 rounded-xl shadow-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-500" />
                  <Input
                    type="text"
                    placeholder="Search courses, exams, resources..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    autoFocus
                    className="pl-10 pr-12 py-2 border-white/30 bg-white/50 backdrop-blur-sm focus:bg-white/80 focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 rounded-xl"
                  />
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsSearchOpen(false)
                      setSearchQuery('')
                    }}
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 p-0 hover:bg-white/20 rounded-lg"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Right Actions */}
        <div className="flex items-center gap-x-3 ml-auto">
          {/* Quick Actions - Desktop */}
          <div className="hidden lg:flex items-center gap-x-1">
            <Button variant="ghost" size="sm" className="hover:bg-white/20 rounded-lg p-2">
              <BookOpen className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" className="hover:bg-white/20 rounded-lg p-2">
              <BarChart3 className="h-4 w-4" />
            </Button>
          </div>

          {/* Search Toggle - Mobile */}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSearchOpen(true)}
            className="lg:hidden p-2 hover:bg-white/20 rounded-xl transition-all duration-200"
          >
            <Search className="h-5 w-5 text-slate-600" />
          </Button>

          {/* Notifications */}
          <div className="relative">
            <NotificationBell />
          </div>

          {/* User Menu */}
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  )
}
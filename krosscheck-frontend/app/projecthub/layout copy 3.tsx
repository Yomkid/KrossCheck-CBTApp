// /src/app/projecthub/layout.tsx

'use client'

import { useState, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useAuth } from '@/contexts/AuthContext'
import Link from 'next/link'
import {
  Home, ShoppingBag, Briefcase, Users, Layers,
  LayoutDashboard, Package, MessageSquare, ShieldCheck,
  TrendingUp, Sparkles, ChevronRight, Menu, X,
  Search, Bell, User, LogOut, Settings, Plus,
} from 'lucide-react'
import { Button } from '@/components/system/button'
import { Input } from '@/components/system/input'
import { cn } from '@/lib/utils/projecthub'
import { useAuthGuard } from '@/hooks/useAuthGuard'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
})

// ✅ Navigation items
const NAV_ITEMS = [
  { href: '/projecthub', label: 'Marketplace', icon: Home },
  { href: '/projecthub/creators', label: 'Creators', icon: Users },
  { href: '/projecthub/topics', label: 'Topics', icon: Layers },
  { href: '/projecthub/requests/feed', label: 'Jobs', icon: Briefcase },
]

const PRIVATE_NAV_ITEMS = [
  { href: '/projecthub/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/projecthub/orders', label: 'Orders', icon: Package },
  { href: '/projecthub/listings', label: 'My Listings', icon: Layers },
  { href: '/projecthub/requests/feed', label: 'Job Feed', icon: Briefcase },
]

// ✅ Public paths
const PUBLIC_PATHS = [
  '/projecthub',
  '/projecthub/projects',
  '/projecthub/creators',
  '/projecthub/topics',
  '/projecthub/requests/feed',
]

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(path => pathname === path || pathname.startsWith(path + '/'))
}

// ============================================================
// MAIN LAYOUT
// ============================================================
export default function ProjectHubLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { user, isLoading } = useAuth()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 1024)
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Close sidebar on route change
  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  const isPublic = isPublicPath(pathname)

  return (
    <QueryClientProvider client={queryClient}>
      <div className="min-h-screen bg-slate-50">
        {/* Header */}
        <Header 
          isPublic={isPublic} 
          user={user}
          onMenuClick={() => setSidebarOpen(!sidebarOpen)}
          sidebarOpen={sidebarOpen}
        />

        <div className="flex">
          {/* Sidebar - Desktop */}
          {!isPublic && (
            <DesktopSidebar user={user} pathname={pathname} />
          )}

          {/* Mobile Sidebar */}
          {!isPublic && (
            <MobileSidebar 
              isOpen={sidebarOpen} 
              onClose={() => setSidebarOpen(false)}
              user={user}
              pathname={pathname}
            />
          )}

          {/* Main Content */}
          <main className={cn(
            'flex-1 min-h-screen',
            !isPublic && 'lg:ml-64',
            'transition-all duration-200'
          )}>
            <div className={cn(
              'mx-auto px-4 sm:px-6 py-6',
              isPublic ? 'max-w-7xl' : 'max-w-5xl'
            )}>
              {children}
            </div>
          </main>
        </div>
      </div>
    </QueryClientProvider>
  )
}

// ============================================================
// HEADER COMPONENT
// ============================================================
function Header({ 
  isPublic, 
  user, 
  onMenuClick,
  sidebarOpen 
}: { 
  isPublic: boolean
  user: any
  onMenuClick: () => void
  sidebarOpen: boolean
}) {
  const pathname = usePathname()
  const isHome = pathname === '/projecthub'

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-slate-200">
      <div className="px-4 h-14 flex items-center justify-between">
        {/* Left */}
        <div className="flex items-center gap-3">
          {!isPublic && (
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 transition-colors"
            >
              {sidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          )}

          <Link href="/projecthub" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
              <Layers className="h-4 w-4 text-white" />
            </div>
            <span className="font-bold text-lg text-slate-900">ProjectHub</span>
            {!isPublic && (
              <span className="text-xs text-slate-400 hidden sm:inline">·</span>
            )}
            {!isPublic && (
              <span className="text-xs text-slate-400 hidden sm:inline">Creator Hub</span>
            )}
          </Link>
        </div>

        {/* Center - Search (desktop) */}
        {!isPublic && (
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <Input
                placeholder="Search projects, creators..."
                className="w-full pl-9 h-9 bg-slate-50 border-slate-200 rounded-full text-sm focus:bg-white"
              />
            </div>
          </div>
        )}

        {/* Right */}
        <div className="flex items-center gap-2">
          {isPublic ? (
            // Public header buttons
            <>
              <Link 
                href="/projecthub?tab=store" 
                className={cn(
                  'text-sm px-3 py-1.5 rounded-lg transition-colors',
                  isHome ? 'text-emerald-600 font-medium' : 'text-slate-600 hover:bg-slate-100'
                )}
              >
                Browse
              </Link>
              <Link 
                href="/projecthub/requests/feed" 
                className="text-sm text-slate-600 hover:bg-slate-100 px-3 py-1.5 rounded-lg transition-colors"
              >
                Jobs
              </Link>
              <Button asChild variant="outline" size="sm" className="border-slate-200">
                <Link href="/login?redirect=/projecthub">
                  <User className="h-4 w-4 mr-1.5" />
                  Sign in
                </Link>
              </Button>
              <Button asChild size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                <Link href="/projecthub/requests/new">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Post
                </Link>
              </Button>
            </>
          ) : (
            // Private header buttons
            <>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-9 w-9 p-0 rounded-full hover:bg-slate-100"
              >
                <Bell className="h-5 w-5 text-slate-600" />
              </Button>
              <Button 
                variant="ghost" 
                size="sm" 
                className="h-9 w-9 p-0 rounded-full hover:bg-slate-100"
              >
                <MessageSquare className="h-5 w-5 text-slate-600" />
              </Button>
              <Link href="/projecthub/requests/new">
                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700">
                  <Plus className="h-4 w-4 mr-1.5" />
                  Post request
                </Button>
              </Link>
              <Link href="/profile" className="hidden sm:block">
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold text-sm">
                  {user?.firstName?.[0] || 'U'}
                </div>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

// ============================================================
// DESKTOP SIDEBAR
// ============================================================
function DesktopSidebar({ user, pathname }: { user: any; pathname: string }) {
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  return (
    <aside className="hidden lg:block fixed left-0 top-14 bottom-0 w-64 bg-white border-r border-slate-200 overflow-y-auto">
      <div className="p-4 space-y-6">
        {/* User card */}
        {user && (
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
              {user.firstName?.[0] || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">
                {user.firstName} {user.lastName}
              </p>
              <p className="text-xs text-slate-500 truncate">{user.email}</p>
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="space-y-1">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Main
          </p>
          {NAV_ITEMS.map(item => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
                  active
                    ? 'bg-emerald-50 text-emerald-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className={cn('h-5 w-5', active ? 'text-emerald-600' : 'text-slate-400')} />
                {item.label}
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-600" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Creator section */}
        <nav className="space-y-1">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
            Creator
          </p>
          {PRIVATE_NAV_ITEMS.map(item => {
            const Icon = item.icon
            const active = isActive(item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
                  active
                    ? 'bg-emerald-50 text-emerald-700 font-medium'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                )}
              >
                <Icon className={cn('h-5 w-5', active ? 'text-emerald-600' : 'text-slate-400')} />
                {item.label}
                {active && (
                  <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-600" />
                )}
              </Link>
            )
          })}
        </nav>

        {/* Verification CTA */}
        <div className="pt-4 border-t border-slate-200">
          <Link
            href="/projecthub/creator/verify"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-emerald-100/50 border border-emerald-200/50 hover:border-emerald-300 transition-all"
          >
            <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
              <ShieldCheck className="h-4 w-4 text-emerald-700" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-emerald-800">Get verified</p>
              <p className="text-xs text-emerald-600/70">Bid on jobs & earn more</p>
            </div>
            <ChevronRight className="h-4 w-4 text-emerald-500" />
          </Link>
        </div>

        {/* Bottom */}
        <div className="pt-4 border-t border-slate-200 space-y-1">
          <Link
            href="/settings"
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all"
          >
            <Settings className="h-5 w-5 text-slate-400" />
            Settings
          </Link>
          <button
            className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all w-full"
          >
            <LogOut className="h-5 w-5 text-slate-400" />
            Logout
          </button>
        </div>
      </div>
    </aside>
  )
}

// ============================================================
// MOBILE SIDEBAR
// ============================================================
function MobileSidebar({ 
  isOpen, 
  onClose, 
  user, 
  pathname 
}: { 
  isOpen: boolean
  onClose: () => void
  user: any
  pathname: string
}) {
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/')

  if (!isOpen) return null

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/40 z-40 lg:hidden"
        onClick={onClose}
      />
      
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-72 bg-white z-50 shadow-xl overflow-y-auto">
        <div className="p-4 space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <Link href="/projecthub" className="flex items-center gap-2" onClick={onClose}>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-600">
                <Layers className="h-4 w-4 text-white" />
              </div>
              <span className="font-bold text-lg text-slate-900">ProjectHub</span>
            </Link>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100">
              <X className="h-5 w-5 text-slate-600" />
            </button>
          </div>

          {/* User card */}
          {user && (
            <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
              <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
                {user.firstName?.[0] || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 truncate">
                  {user.firstName} {user.lastName}
                </p>
                <p className="text-xs text-slate-500 truncate">{user.email}</p>
              </div>
            </div>
          )}

          {/* Navigation */}
          <nav className="space-y-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Main
            </p>
            {NAV_ITEMS.map(item => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
                    active
                      ? 'bg-emerald-50 text-emerald-700 font-medium'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className={cn('h-5 w-5', active ? 'text-emerald-600' : 'text-slate-400')} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Creator section */}
          <nav className="space-y-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
              Creator
            </p>
            {PRIVATE_NAV_ITEMS.map(item => {
              const Icon = item.icon
              const active = isActive(item.href)
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
                    active
                      ? 'bg-emerald-50 text-emerald-700 font-medium'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )}
                >
                  <Icon className={cn('h-5 w-5', active ? 'text-emerald-600' : 'text-slate-400')} />
                  {item.label}
                </Link>
              )
            })}
          </nav>

          {/* Verification CTA */}
          <div className="pt-4 border-t border-slate-200">
            <Link
              href="/projecthub/creator/verify"
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-emerald-100/50 border border-emerald-200/50"
            >
              <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-emerald-800">Get verified</p>
                <p className="text-xs text-emerald-600/70">Bid on jobs & earn more</p>
              </div>
              <ChevronRight className="h-4 w-4 text-emerald-500" />
            </Link>
          </div>

          {/* Bottom */}
          <div className="pt-4 border-t border-slate-200 space-y-1">
            <Link
              href="/settings"
              onClick={onClose}
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all"
            >
              <Settings className="h-5 w-5 text-slate-400" />
              Settings
            </Link>
            <button
              className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all w-full"
            >
              <LogOut className="h-5 w-5 text-slate-400" />
              Logout
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
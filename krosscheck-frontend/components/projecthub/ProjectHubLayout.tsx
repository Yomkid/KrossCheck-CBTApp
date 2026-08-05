import Link from 'next/link'
import { ReactNode } from 'react'
import {
  ShoppingBag,
  LayoutDashboard,
  Briefcase,
  Package,
  MessageSquare,
  Star,
  ShieldCheck,
  ChevronRight,
  Layers,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const NAV_ITEMS = [
  {
    group: 'Marketplace',
    items: [
      { href: '/projecthub', label: 'Browse marketplace', icon: ShoppingBag },
    ],
  },
  {
    group: 'Buyer',
    items: [
      { href: '/projecthub/requests/new', label: 'Post a request', icon: Briefcase },
      { href: '/projecthub/orders', label: 'My orders', icon: Package },
    ],
  },
  {
    group: 'Creator',
    items: [
      { href: '/projecthub/dashboard', label: 'Creator dashboard', icon: LayoutDashboard },
      { href: '/projecthub/listings', label: 'My listings', icon: Layers },
      { href: '/projecthub/requests/feed', label: 'Job feed', icon: Briefcase },
    ],
  },
]

interface ProjectHubLayoutProps {
  children: ReactNode
  /** current pathname for active state */
  activePath?: string
}

export function ProjectHubLayout({ children, activePath }: ProjectHubLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="hidden lg:flex w-56 flex-col border-r bg-card shrink-0">
        {/* Logo mark */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
            <Layers className="h-4 w-4 text-primary-foreground" />
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight">ProjectHub</p>
            <p className="text-[10px] text-muted-foreground">by KrossCheck</p>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto py-4 px-2">
          {NAV_ITEMS.map(group => (
            <div key={group.group} className="mb-5">
              <p className="px-2 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground/60">
                {group.group}
              </p>
              {group.items.map(item => {
                const Icon = item.icon
                const isActive = activePath === item.href
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      'flex items-center gap-2.5 rounded-lg px-2 py-2 text-sm transition-colors mb-0.5',
                      isActive
                        ? 'bg-primary/10 text-primary font-medium'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )}
                  >
                    <Icon className="h-4 w-4 flex-shrink-0" />
                    {item.label}
                  </Link>
                )
              })}
            </div>
          ))}
        </nav>

        {/* Creator verification CTA */}
        <div className="p-3 border-t">
          <Link
            href="/projecthub/creator/verify"
            className="flex items-center gap-2 rounded-lg border border-dashed border-primary/40 bg-primary/5 px-3 py-2.5 text-xs text-primary hover:bg-primary/10 transition-colors"
          >
            <ShieldCheck className="h-4 w-4 flex-shrink-0" />
            <span className="flex-1 font-medium">Become a verified creator</span>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
          </Link>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b bg-background/95 backdrop-blur px-4 lg:px-6">
          {/* Mobile logo */}
          <div className="flex items-center gap-2 lg:hidden">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary">
              <Layers className="h-3.5 w-3.5 text-primary-foreground" />
            </div>
            <span className="text-sm font-semibold">ProjectHub</span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <Link
              href="/projecthub/requests/new"
              className="hidden sm:flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
            >
              <Briefcase className="h-3.5 w-3.5" />
              Post a request
            </Link>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto">
          <div className="mx-auto max-w-6xl px-4 lg:px-6 py-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  )
}
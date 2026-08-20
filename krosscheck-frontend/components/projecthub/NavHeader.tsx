// /src/components/projecthub/NavHeader.tsx

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import {
  Home,
  Package,
  Briefcase,
  Layers,
  Users,
  LayoutDashboard,
  Wallet,
  BarChart3,
  Settings,
  FileCheck2,
  AlertTriangle,
  ShieldCheck,
  ChevronDown,
  X,
  ArrowLeft,
  ShoppingBag,
  Star,
  MessageSquare,
  User,
  DiamondIcon,
  ArrowUpCircle,
  Crown,
} from 'lucide-react'

import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'
import { cn } from '@/lib/utils/projecthub'
import { Icons } from '../icons'

interface NavHeaderProps {
  onMenuClick?: () => void
}

type NavigationMode = 'public' | 'creator' | 'admin'

interface NavItem {
  href: string
  label: string
  icon: React.ElementType
}

interface Workspace {
  mode: NavigationMode
  label: string
  description: string
  icon: React.ElementType
}

/* -------------------------------------------------------------------------- */
/* PUBLIC NAVIGATION                                                          */
/* -------------------------------------------------------------------------- */

const PUBLIC_NAV: NavItem[] = [
  {
    href: '/projecthub',
    label: 'Home',
    icon: Home,
  },
  {
    href: '/projecthub/projects',
    label: 'Protect Store',
    icon: ShoppingBag,
  },
  {
    href: '/projecthub/requests/feed',
    label: 'Jobs',
    icon: Briefcase,
  },
  {
    href: '/projecthub/topics',
    label: 'Topics',
    icon: Layers,
  },
  {
    href: '/projecthub/creators',
    label: 'Creators',
    icon: Users,
  },
  {
    href: '/projecthub/orders?role=buyer',
    label: 'My Orders',
    icon: Package,
  },
  {
    href: '/projecthub/request/mine',
    label: 'My Requests',
    icon: Briefcase,
  },
  {
    href: '#',
    label: 'Saved',
    icon: Star,
  },
  {
    href: '#',
    label: 'Messages',
    icon: Users,
  },
  {
    href: '/dashboard/wallet',
    label: 'PeakPay Wallet',
    icon: Wallet,
  },
]

/* -------------------------------------------------------------------------- */
/* CREATOR NAVIGATION                                                         */
/* -------------------------------------------------------------------------- */

const CREATOR_NAV: NavItem[] = [
  {
    href: '/projecthub/creator',
    label: 'Studio',
    icon: LayoutDashboard,
  },
  {
    href: '/projecthub/listings',
    label: 'My Listings',
    icon: Layers,
  },
  {
    href: '/projecthub/orders?role=creator',
    label: 'Orders',
    icon: Package,
  },
  {
    href: '/projecthub/creator/featured',
    label: 'Featured',
    icon: Star,
  },
  {
    href: '/projecthub/creator/upgrade',
    label: 'Upgrade',
    icon: Crown,
  },
  {
    href: '/projecthub/creator/profile',
    label: 'My Profile',
    icon: User,
  },


  // {
  //   href: '#/projecthub/creator/requests',
  //   label: 'Requests',
  //   icon: Briefcase,
  // },
  // {
  //   href: '/projecthub/creator/earnings',
  //   label: 'Earnings',
  //   icon: Wallet,
  // },
  // {
  //   href: '/projecthub/creator/analytics',
  //   label: 'Analytics',
  //   icon: BarChart3,
  // },
  // {
  //   href: '/projecthub/creator/messages',
  //   label: 'Messages',
  //   icon: MessageSquare,
  // },
  // {
  //   href: '/projecthub/creator/review',
  //   label: 'Reviews',
  //   icon: Stars,
  // },
]

/* -------------------------------------------------------------------------- */
/* ADMIN NAVIGATION                                                           */
/* -------------------------------------------------------------------------- */

const ADMIN_NAV: NavItem[] = [
  {
    href: '/projecthub/admin',
    label: 'Dashboard',
    icon: LayoutDashboard,
  },
  {
    href: '/projecthub/admin/verifications',
    label: 'Verifications',
    icon: FileCheck2,
  },
  {
    href: '/projecthub/admin/disputes',
    label: 'Disputes',
    icon: AlertTriangle,
  },
  {
    href: '/projecthub/admin/payments',
    label: 'Payments',
    icon: Wallet,
  },
  {
    href: '/projecthub/admin/analytics',
    label: 'Analytics',
    icon: Settings,
  },
  {
    href: '/projecthub/admin/settings',
    label: 'Settings',
    icon: Settings,
  },

]

/* -------------------------------------------------------------------------- */
/* NAV HEADER                                                                 */
/* -------------------------------------------------------------------------- */

export function NavHeader({ onMenuClick }: NavHeaderProps) {
  const pathname = usePathname()

  const {
    loading,
    isCreator,
    isVerifiedCreator,
    isAdmin,
  } = useProjectHubAccess()

  const [mobileOpen, setMobileOpen] = useState(false)
  const [workspaceOpen, setWorkspaceOpen] = useState(false)

  /* ------------------------------------------------------------------------ */
  /* Determine current workspace from URL                                    */
  /* ------------------------------------------------------------------------ */

  const activeMode = useMemo<NavigationMode>(() => {
    if (pathname.startsWith('/projecthub/admin')) {
      return 'admin'
    }

    if (
      pathname.startsWith('/projecthub/creator') ||
      pathname.startsWith('/projecthub/listings') ||
      pathname === '/projecthub/orders' ||
      pathname.includes('role=creator')
    ) {
      return 'creator'
    }

    return 'public'
  }, [pathname])

  /* ------------------------------------------------------------------------ */
  /* Navigation for current workspace                                        */
  /* ------------------------------------------------------------------------ */

  const navigation = useMemo(() => {
    switch (activeMode) {
      case 'admin':
        return ADMIN_NAV

      case 'creator':
        return CREATOR_NAV

      default:
        return PUBLIC_NAV
    }
  }, [activeMode])


  const MAX_VISIBLE_NAV_ITEMS = 5

  const visibleNavigation = navigation.slice(0, MAX_VISIBLE_NAV_ITEMS)
  const moreNavigation = navigation.slice(MAX_VISIBLE_NAV_ITEMS)

  /* ------------------------------------------------------------------------ */
  /* Workspace options                                                       */
  /* ------------------------------------------------------------------------ */

  const workspaces = useMemo<Workspace[]>(() => {
    const items: Workspace[] = []

    if (isCreator) {
      items.push({
        mode: 'creator',
        label: 'CREATOR STUDIO',
        description: isVerifiedCreator
          ? 'Manage your projects and earnings'
          : 'Manage your creator account',
        icon: ShieldCheck,
      })
    }

    if (isAdmin) {
      items.push({
        mode: 'admin',
        label: 'PLATFORM ADMIN',
        description: 'Manage and monitor ProjectHub',
        icon: ShieldCheck,
      })
    }

    return items
  }, [isCreator, isVerifiedCreator, isAdmin])

  const workspaceLabel =
    activeMode === 'creator'
      ? 'CREATOR STUDIO'
      : activeMode === 'admin'
        ? 'PLATFORM ADMIN'
        : null

  /* ------------------------------------------------------------------------ */
  /* Active navigation item                                                  */
  /* ------------------------------------------------------------------------ */

  const isActive = (href: string) => {
    const path = href.split('?')[0]

    if (path === '/projecthub') {
      return pathname === '/projecthub'
    }

    return pathname === path || pathname.startsWith(`${path}/`)
  }

  /* ------------------------------------------------------------------------ */
  /* Close mobile navigation when route changes                              */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    setMobileOpen(false)
    setWorkspaceOpen(false)
  }, [pathname])

  /* ------------------------------------------------------------------------ */
  /* Prevent body scrolling while mobile drawer is open                      */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    if (!mobileOpen) return

    const previousOverflow = document.body.style.overflow

    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [mobileOpen])

  /* ------------------------------------------------------------------------ */
  /* Switch workspace                                                        */
  /* ------------------------------------------------------------------------ */

  const goToWorkspace = (mode: NavigationMode) => {
    setWorkspaceOpen(false)
    setMobileOpen(false)

    if (mode === 'creator') {
      window.location.href = '/projecthub/creator'
      return
    }

    if (mode === 'admin') {
      window.location.href = '/projecthub/admin'
      return
    }

    window.location.href = '/projecthub'
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                  */
  /* ------------------------------------------------------------------------ */

  return (
    <>
      <nav className="relative z-40 w-full border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-12 w-full items-stretch px-4 sm:px-6 lg:px-0">

          {/* ================================================================ */}
          {/* DESKTOP                                                          */}
          {/* ================================================================ */}

          <div className="hidden min-w-0 flex-1 items-stretch lg:flex">

            {/* Back to ProjectHub */}
            {activeMode !== 'public' && (
              <Link
                href="/projecthub"
                className="
                  flex
                  shrink-0
                  items-center
                  gap-2
                  border-r
                  border-slate-100
                  px-4
                  text-[12px]
                  font-semibold
                  text-slate-500
                  transition-colors
                  hover:bg-slate-50
                  hover:text-slate-900
                "
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                ProjectHub
              </Link>
            )}

            {/* Navigation */}
            {visibleNavigation.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    `
                      group
                      relative
                      flex
                      h-full
                      shrink-0
                      items-center
                      gap-2
                      px-4
                      text-[12px]
                      font-semibold
                      tracking-[-0.01em]
                      transition-colors
                    `,
                    active
                      ? 'bg-slate-50 text-slate-900'
                      : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4 transition-colors',
                      active
                        ? 'text-blue-600'
                        : 'text-slate-400 group-hover:text-slate-600',
                    )}
                  />

                  <span>{item.label}</span>

                  {/* Active indicator */}
                  <span
                    className={cn(
                      `
                        absolute
                        bottom-0
                        left-0
                        right-0
                        h-0.5
                        transition-opacity
                      `,
                      active
                        ? 'bg-blue-600 opacity-100'
                        : 'opacity-0',
                    )}
                  />
                </Link>
              )
            })}

            {moreNavigation.length > 0 && (
              <MoreNavigation
                items={moreNavigation}
                isActive={isActive}
              />
            )}
          </div>

          {/* ================================================================ */}
          {/* DESKTOP WORKSPACE                                                */}
          {/* ================================================================ */}

          <div className="ml-auto hidden items-stretch lg:flex">
            {workspaces.length > 0 && (
              <WorkspaceSwitcher
                activeMode={activeMode}
                activeLabel={workspaceLabel}
                workspaces={workspaces}
                open={workspaceOpen}
                onToggle={() => setWorkspaceOpen((value) => !value)}
                onChange={goToWorkspace}
              />
            )}
          </div>

          {/* ================================================================ */}
          {/* MOBILE                                                           */}
          {/* ================================================================ */}

          <div className="flex w-full items-center justify-between lg:hidden">

            <div className="flex min-w-0 items-center">
              {activeMode === 'public' ? (
                <span className="text-[12px] font-bold tracking-tight text-slate-800">
                  {/* ProjectHub */}
                  {/* =========================================
            LOGO
        ========================================== */}
                  <Link
                    href="/projecthub"
                    className="flex shrink-0 items-center gap-2.5"
                  >
                    <span className="flex items-center justify-center">
                      <Icons.projectHubLogo />
                    </span>

                    <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
                      [G<span className="text-blue-600">i</span>GHub]
                    </span>
                    {/* <span className="border-l border-slate-200 pl-2.5 text-[18px] font-bold tracking-[-0.03em] text-slate-900 sm:text-[20px]">
            ProjectHub
          </span> */}
                  </Link>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => goToWorkspace('public')}
                  className="
                    flex
                    items-center
                    gap-2
                    text-[12px]
                    font-semibold
                    text-slate-600
                    hover:text-slate-900
                  "
                >
                  <ArrowLeft className="h-4 w-4" />
                  {workspaceLabel}
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">

              {/* Workspace badge */}
              {workspaces.length > 0 && (
                <WorkspaceSwitcher
                  mobile
                  activeMode={activeMode}
                  activeLabel={workspaceLabel}
                  workspaces={workspaces}
                  open={workspaceOpen}
                  onToggle={() => setWorkspaceOpen((value) => !value)}
                  onChange={goToWorkspace}
                />
              )}

              {/* Hamburger */}
              <button
                type="button"
                onClick={() => setMobileOpen(true)}
                className="
                  flex
                  h-9
                  w-9
                  items-center
                  justify-center
                  rounded-lg
                  text-slate-500
                  transition-colors
                  hover:bg-slate-100
                  hover:text-slate-900
                "
                aria-label="Open ProjectHub navigation"
              >
                <MenuIcon />
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* ================================================================ */}
      {/* MOBILE DRAWER                                                   */}
      {/* ================================================================ */}

      <MobileNavigation
        open={mobileOpen}
        mode={activeMode}
        navigation={navigation}
        isActive={isActive}
        onClose={() => setMobileOpen(false)}
        onPublic={() => goToWorkspace('public')}
        workspaceLabel={workspaceLabel}
      />
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* WORKSPACE SWITCHER                                                        */
/* -------------------------------------------------------------------------- */

function WorkspaceSwitcher({
  activeMode,
  activeLabel,
  workspaces,
  open,
  onToggle,
  onChange,
  mobile = false,
}: {
  activeMode: NavigationMode
  activeLabel: string | null
  workspaces: Workspace[]
  open: boolean
  onToggle: () => void
  onChange: (mode: NavigationMode) => void
  mobile?: boolean
}) {
  if (!workspaces.length) {
    return null
  }

  return (
    <div className="relative flex items-center">

      <button
        type="button"
        onClick={onToggle}
        className={cn(
          `
            flex
            items-center
            gap-2
            font-semibold
            text-white
            transition-colors
          `,
          mobile
            ? 'rounded-lg px-2.5 py-1.5 text-[11px]'
            : 'h-full rounded-none px-4 text-[12px]',
          'bg-blue-600 hover:bg-blue-700',
        )}
      >
        <ShieldCheck className="h-3.5 w-3.5" />

        <span className={mobile ? 'max-w-[95px] truncate' : ''}>
          {activeLabel || 'Workspace'}
        </span>

        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform',
            open && 'rotate-180',
          )}
        />
      </button>

      {open && (
        <>
          {/* Outside click layer */}
          <button
            type="button"
            aria-label="Close workspace menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={onToggle}
          />

          {/* Dropdown */}
          <div
            className="
              absolute
              right-0
              top-[calc(100%+6px)]
              z-50
              w-[270px]
              overflow-hidden
              rounded-xl
              border
              border-slate-200
              bg-white
              p-1.5
              shadow-xl
            "
          >
            <p className="px-3 pb-2 pt-2 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-400">
              Switch workspace
            </p>

            {/* Public ProjectHub */}
            <button
              type="button"
              onClick={() => onChange('public')}
              className={cn(
                `
                  flex
                  w-full
                  items-center
                  gap-3
                  rounded-lg
                  px-3
                  py-2.5
                  text-left
                  transition-colors
                `,
                activeMode === 'public'
                  ? 'bg-slate-50'
                  : 'hover:bg-slate-50',
              )}
            >
              <span
                className={cn(
                  `
                    flex
                    h-8
                    w-8
                    shrink-0
                    items-center
                    justify-center
                    rounded-lg
                  `,
                  activeMode === 'public'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-slate-100 text-slate-500',
                )}
              >
                <Home className="h-4 w-4" />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-slate-800">
                  ProjectHub
                </span>

                <span className="block text-[11px] text-slate-400">
                  Explore the marketplace
                </span>
              </span>
            </button>

            {/* Creator / Admin */}
            {workspaces.map((workspace) => {
              const Icon = workspace.icon
              const active = workspace.mode === activeMode

              return (
                <button
                  key={workspace.mode}
                  type="button"
                  onClick={() => onChange(workspace.mode)}
                  className={cn(
                    `
                      flex
                      w-full
                      items-center
                      gap-3
                      rounded-lg
                      px-3
                      py-2.5
                      text-left
                      transition-colors
                    `,
                    active
                      ? 'bg-blue-50'
                      : 'hover:bg-slate-50',
                  )}
                >
                  <span
                    className={cn(
                      `
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg
                      `,
                      active
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-slate-100 text-slate-500',
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span
                      className={cn(
                        'block text-sm font-semibold',
                        active
                          ? 'text-blue-800'
                          : 'text-slate-800',
                      )}
                    >
                      {workspace.label}
                    </span>

                    <span className="block truncate text-[11px] text-slate-400">
                      {workspace.description}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}

/* -------------------------------------------------------------------------- */
/* MOBILE NAVIGATION                                                         */
/* -------------------------------------------------------------------------- */

function MobileNavigation({
  open,
  mode,
  navigation,
  isActive,
  onClose,
  onPublic,
  workspaceLabel,
}: {
  open: boolean
  mode: NavigationMode
  navigation: NavItem[]
  isActive: (href: string) => boolean
  onClose: () => void
  onPublic: () => void
  workspaceLabel: string | null
}) {
  if (!open) {
    return null
  }

  return (
    <>
      {/* Overlay */}
      <div
        className="
          fixed
          inset-0
          z-[90]
          bg-slate-900/30
          backdrop-blur-[1px]
          lg:hidden
        "
        onClick={onClose}
      />

      {/* Drawer */}
      <aside
        className="
          fixed
          inset-y-0
          right-0
          z-[100]
          flex
          w-[320px]
          max-w-[88vw]
          flex-col
          bg-white
          shadow-2xl
          lg:hidden
        "
      >

        {/* Drawer header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-4">

          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">
              {mode === 'admin'
                ? 'Platform Admin'
                : mode === 'creator'
                  ? 'Creator Studio'
                  : 'ProjectHub'}
            </p>

            <p className="text-[11px] text-slate-400">
              {mode === 'admin'
                ? 'Administration'
                : mode === 'creator'
                  ? 'Creator workspace'
                  : ''}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="
              flex
              h-9
              w-9
              shrink-0
              items-center
              justify-center
              rounded-lg
              text-slate-500
              transition-colors
              hover:bg-slate-100
              hover:text-slate-900
            "
            aria-label="Close navigation"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto p-3">

          <div className="space-y-1">

            {navigation.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onClose}
                  className={cn(
                    `
                      flex
                      items-center
                      gap-3
                      rounded-xl
                      px-3
                      py-3
                      text-sm
                      font-semibold
                      transition-colors
                    `,
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-[18px] w-[18px]',
                      active
                        ? 'text-blue-600'
                        : 'text-slate-400',
                    )}
                  />

                  <span>{item.label}</span>

                  {active && (
                    <span className="ml-auto h-1.5 w-1.5 rounded-full bg-blue-600" />
                  )}
                </Link>
              )
            })}
          </div>
        </nav>

        {/* Workspace footer */}
        {mode !== 'public' && (
          <div className="border-t border-slate-200 p-3">

            <button
              type="button"
              onClick={() => {
                onPublic()
                onClose()
              }}
              className="
                flex
                w-full
                items-center
                gap-3
                rounded-xl
                px-3
                py-3
                text-sm
                font-semibold
                text-slate-600
                transition-colors
                hover:bg-slate-50
                hover:text-slate-900
              "
            >
              <ArrowLeft className="h-[18px] w-[18px] text-slate-400" />

              <span>Back to ProjectHub</span>
            </button>

          </div>
        )}
      </aside>
    </>
  )
}

/* -------------------------------------------------------------------------- */
/* MENU ICON                                                                  */
/* -------------------------------------------------------------------------- */

function MenuIcon() {
  return (
    <span className="flex flex-col gap-[4px]">
      <span className="block h-[1.5px] w-4 bg-current" />
      <span className="block h-[1.5px] w-4 bg-current" />
      <span className="block h-[1.5px] w-3 bg-current" />
    </span>
  )
}

function MoreNavigation({
  items,
  isActive,
}: {
  items: NavItem[]
  isActive: (href: string) => boolean
}) {
  const [open, setOpen] = useState(false)

  const hasActiveItem = items.some((item) => isActive(item.href))

  return (
    <div className="relative flex items-stretch">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          'group relative flex h-full items-center gap-2 px-4 text-[12px] font-semibold tracking-[-0.01em] transition-colors',
          hasActiveItem
            ? 'bg-slate-50 text-slate-900'
            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900',
        )}
      >
        More

        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform',
            open && 'rotate-180',
          )}
        />

        <span
          className={cn(
            'absolute bottom-0 left-2 right-2 h-0.5 rounded-full',
            hasActiveItem ? 'bg-blue-600' : 'opacity-0',
          )}
        />
      </button>

      {open && (
        <>
          <button
            type="button"
            aria-label="Close more menu"
            className="fixed inset-0 z-40 cursor-default"
            onClick={() => setOpen(false)}
          />

          <div className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
            {items.map((item) => {
              const Icon = item.icon
              const active = isActive(item.href)

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                    active
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900',
                  )}
                >
                  <Icon
                    className={cn(
                      'h-4 w-4',
                      active
                        ? 'text-blue-600'
                        : 'text-slate-400',
                    )}
                  />

                  <span>{item.label}</span>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
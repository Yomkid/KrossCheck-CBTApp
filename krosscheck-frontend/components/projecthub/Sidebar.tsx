// /src/components/projecthub/Sidebar.tsx

'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
    Home, ShoppingCart, Briefcase, Users, Layers,
    LayoutDashboard, Package, ShieldCheck, FileCheck2,
    AlertTriangle, Wallet, Settings, LogOut, X, ChevronRight,
} from 'lucide-react'
import { cn } from '@/lib/utils/projecthub'
import { useAuth } from '@/contexts/AuthContext'
import { useProjectHubAccess } from '@/hooks/useProjectHubAccess'

interface SidebarProps {
    isOpen: boolean
    onClose: () => void
}

// Visible to every authenticated user — browsing + buyer actions
const EXPLORE_ITEMS = [
    { href: '/projecthub', label: 'Home', icon: Home },
    { href: '/projecthub/projects', label: 'Store', icon: Package },
    { href: '/projecthub/requests/feed', label: 'Jobs', icon: Briefcase },
    { href: '/projecthub/topics', label: 'Topics', icon: Layers },
    { href: '/projecthub/creators', label: 'Creators', icon: Users },
]

const BUYER_ITEMS = [
    { href: '/projecthub/orders?role=buyer', label: 'My Orders', icon: ShoppingCart },
    { href: '/projecthub/requests/mine', label: 'My Requests', icon: Briefcase },
    { href: '/projecthub/escrow', label: 'My Payments', icon: Wallet },
]

// Only shown to users with a HubCreatorProfile
const CREATOR_ITEMS = [
    { href: '/projecthub/creator', label: 'Dashboard', icon: LayoutDashboard },
    { href: '/projecthub/listings', label: 'My Listings', icon: Layers },
    { href: '/projecthub/orders?role=creator', label: 'Orders (as Creator)', icon: Package },
]

// Only shown to system admins or PROJECTHUB_MANAGE_* permission holders.
// TODO: replace this static array with rows fetched from the platform
// Menu system once ProjectHub admin Menu/RoleMenu entries are seeded —
// see reconciliation note below.
const ADMIN_ITEMS = [
    { href: '/projecthub/admin/verifications', label: 'Verifications', icon: FileCheck2 },
    { href: '/projecthub/admin/disputes', label: 'Disputes', icon: AlertTriangle },
    { href: '/projecthub/admin/payments', label: 'Payments Dashboard', icon: Wallet },
    { href: '/projecthub/admin/settings', label: 'Settings', icon: Settings },
]

export function Sidebar({ isOpen, onClose }: SidebarProps) {
    const pathname = usePathname()
    const { user } = useAuth()
    const { loading, isCreator, isVerifiedCreator, isAdmin } = useProjectHubAccess()
    const isActive = (href: string) => {
        const path = href.split('?')[0]
        return pathname === path || pathname.startsWith(path + '/')
    }

    const renderNavGroup = (
        title: string,
        items: typeof EXPLORE_ITEMS,
        onItemClick?: () => void,
    ) => (
        <nav className="space-y-1">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-3 mb-2">
                {title}
            </p>
            {items.map((item) => {
                const Icon = item.icon
                const active = isActive(item.href)
                return (
                    <Link
                        key={item.href}
                        href={item.href}
                        onClick={onItemClick}
                        className={cn(
                            'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all',
                            active
                                ? 'bg-emerald-50 text-emerald-700 font-medium'
                                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                        )}
                    >
                        <Icon className={cn('h-5 w-5', active ? 'text-emerald-600' : 'text-slate-400')} />
                        {item.label}
                        {active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-emerald-600" />}
                    </Link>
                )
            })}
        </nav>
    )

    const renderVerificationCta = (onItemClick?: () => void) => (
        <div className="pt-4 border-t border-slate-200">
            <Link
                href="/projecthub/creator/verify"
                onClick={onItemClick}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-emerald-100/50 border border-emerald-200/50 hover:border-emerald-300 transition-all"
            >
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                    <ShieldCheck className="h-4 w-4 text-emerald-700" />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-emerald-800">
                        {isCreator ? 'Verification pending' : 'Become a creator'}
                    </p>
                    <p className="text-xs text-emerald-600/70">
                        {isCreator ? "We're reviewing your samples" : 'Sell projects & bid on jobs'}
                    </p>
                </div>
                <ChevronRight className="h-4 w-4 text-emerald-500" />
            </Link>
        </div>
    )

    const renderContent = (onItemClick?: () => void) => (
        <div className="p-4 space-y-6">
            {renderNavGroup('Explore', EXPLORE_ITEMS, onItemClick)}
            {renderNavGroup('Buyer', BUYER_ITEMS, onItemClick)}

            {!loading && isCreator && renderNavGroup('Creator', CREATOR_ITEMS, onItemClick)}
            {!loading && !isVerifiedCreator && renderVerificationCta(onItemClick)}

            {!loading && isAdmin && renderNavGroup('Admin', ADMIN_ITEMS, onItemClick)}

            <div className="pt-4 border-t border-slate-200 space-y-1">
                <Link
                    href="/settings"
                    onClick={onItemClick}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all"
                >
                    <Settings className="h-5 w-5 text-slate-400" />
                    Settings
                </Link>
                <button className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-100 transition-all w-full">
                    <LogOut className="h-5 w-5 text-slate-400" />
                    Logout
                </button>
            </div>

            {user && (
                <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="h-10 w-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
                        {user.firstName?.[0] || user.email?.[0] || 'U'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">
                            {user.firstName} {user.lastName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">{user.email}</p>
                    </div>
                </div>
            )}
        </div>
    )

    return (
        <>
            {/* Desktop */}
            <aside className="hidden lg:block fixed left-12 top-14 bottom-0 w-64 bg-white border-r border-slate-200 overflow-y-auto">
                {renderContent()}
            </aside>

            {/* Mobile */}
            {isOpen && (
                <div className="fixed inset-0 bg-black/40 z-40 lg:hidden" onClick={onClose} />
            )}
            <div
                className={cn(
                    'fixed inset-y-0 left-0 w-72 bg-white z-50 shadow-xl overflow-y-auto transition-transform duration-300 lg:hidden',
                    isOpen ? 'translate-x-0' : '-translate-x-full',
                )}
            >
                <div className="flex items-center justify-end p-4">
                    <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100">
                        <X className="h-5 w-5 text-slate-600" />
                    </button>
                </div>
                {renderContent(onClose)}
            </div>

            <style jsx>{`
        nav::-webkit-scrollbar { width: 6px; }
        nav::-webkit-scrollbar-track { background: transparent; }
        nav::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
        nav::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
        </>
    )
}
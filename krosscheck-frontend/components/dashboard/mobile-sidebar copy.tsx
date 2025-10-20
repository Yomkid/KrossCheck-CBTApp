// components/dashboard/mobile-sidebar.tsx
'use client'

import { useState, useEffect } from 'react'
import {
  X,
  Settings,
  HelpCircle,
  LayoutDashboard,
  ClipboardList,
  BookText,
  FileQuestion,
  BarChart3,
  Users,
  Home,
  Building2,
  ChevronDown,
} from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'
import { useAuth } from '@/contexts/AuthContext'

interface MobileSidebarProps {
  isOpen: boolean
  onClose: () => void
}

// Map API menu icons to Lucide icons
const iconComponents = {
  Home,
  LayoutDashboard,
  ClipboardList,
  BookText,
  FileQuestion,
  BarChart3,
  Users,
  Settings,
  HelpCircle,
  Building2,
}

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)

export function MobileSidebar({ isOpen, onClose }: MobileSidebarProps) {
  const pathname = usePathname()
  const { org: activeOrg, memberships, switchOrg, isLoading: authLoading } = useAuth()

  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orgsLoading, setOrgsLoading] = useState(false)

  // Refetch menus whenever active org changes
  useEffect(() => {
    if (isOpen) {
      fetchMenus()
    }
  }, [activeOrg?.id, isOpen])

  const handleOrgSwitch = async (orgId: string) => {
    try {
      setOrgsLoading(true)
      await switchOrg(orgId)
      await fetchMenus()
    } catch (e) {
      console.error('❌ Org switch failed:', e)
      setError('Failed to switch organization. Please try again.')
    } finally {
      setOrgsLoading(false)
    }
  }

  const fetchMenus = async () => {
    try {
      setIsLoading(true)
      setError(null)
      const userMenus = await menuService.getUserMenus(activeOrg?.id || undefined)
      console.log("👉 mobile menus from API:", userMenus)
      setMenus(userMenus)
    } catch (e) {
      console.error('❌ Failed to fetch menus:', e)
      const apiError = handleApiError(e, 'Failed to load navigation menus')
      setError(apiError.message)
      setMenus(getDefaultMenus())
    } finally {
      setIsLoading(false)
    }
  }

  const getDefaultMenus = (): MenuItem[] => [
    {
      id: '1',
      title: 'Dashboard',
      path: '/dashboard',
      icon: 'LayoutDashboard',
      order: 1,
      isVisible: true,
      children: [],
      orgId: null,
      permissionId: null,
      parentId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: '2',
      title: 'Exams',
      path: '/dashboard/exams',
      icon: 'ClipboardList',
      order: 2,
      isVisible: true,
      children: [],
      orgId: null,
      permissionId: null,
      parentId: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ]

  const isActive = (menuPath: string) => {
    if (!menuPath) return false
    if (menuPath === '/dashboard') return pathname === menuPath
    return pathname.startsWith(menuPath)
  }

  const renderMenuItems = (items: MenuItem[], level = 0) =>
    items
      .filter((i) => i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => {
        const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
        const active = item.path ? isActive(item.path) : false

        return (
          <li key={item.id}>
            {item.path ? (
              <Link
                href={item.path}
                className={cn(
                  'group flex items-center gap-x-3 rounded-md p-2 text-base font-medium transition-colors',
                  active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                  level > 0 && 'ml-4 text-sm'
                )}
                onClick={onClose}
              >
                <Icon
                  className={cn(
                    'h-6 w-6 shrink-0',
                    active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                    level > 0 && 'h-4 w-4'
                  )}
                />
                <span>{item.title}</span>
              </Link>
            ) : (
              <div className="flex items-center gap-x-3 p-2 text-base font-medium text-slate-500">
                <Icon className="h-6 w-6 text-slate-400" />
                <span>{item.title}</span>
              </div>
            )}

            {item.children && item.children.length > 0 && (
              <ul className="ml-6 mt-1 space-y-1">{renderMenuItems(item.children, level + 1)}</ul>
            )}
          </li>
        )
      })

  if (!isOpen) return null

  const globalMenus = menus.filter((m) => !m.orgId)
  const orgMenus = menus.filter((m) => m.orgId)

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black bg-opacity-25" onClick={onClose} />

      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-full max-w-xs bg-white shadow-xl">
        <div className="flex h-full flex-col">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <Link href="/dashboard" className="flex items-center space-x-2" onClick={onClose}>
              <Icons.logo />
            </Link>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-6 w-6" />
            </Button>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {error && (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded text-sm m-4 mb-0">
                {error}
              </div>
            )}

            {/* Org Selector */}
            {memberships.length > 0 && (
              <div className="p-4 border-b border-slate-200">
                <label className="block text-sm text-slate-500 mb-2">Organization</label>
                <div className="relative">
                  <select
                    className="w-full border border-slate-300 rounded-md p-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 bg-white appearance-none"
                    value={activeOrg?.id || ''}
                    onChange={(e) => handleOrgSwitch(e.target.value)}
                    disabled={orgsLoading || authLoading}
                  >
                    {memberships.map((m) => (
                      <option key={m.orgId} value={m.orgId}>
                        {m.orgName}
                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
                </div>

                {activeOrg && (
                  <div className="flex items-center mt-3 p-2 bg-slate-50 rounded-md">
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs font-bold">
                      {getInitials(activeOrg.name)}
                    </div>
                    <div className="ml-2">
                      <p className="text-sm font-medium">{activeOrg.name}</p>
                      {memberships.find((m) => m.orgId === activeOrg.id)?.role && (
                        <p className="text-xs text-slate-500 capitalize">
                          {memberships.find((m) => m.orgId === activeOrg.id)?.role.name}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Navigation */}
            <nav className="flex-1 px-4 py-4 overflow-y-auto">
              {isLoading ? (
                <div className="space-y-3">
                  {[...Array(5)].map((_, i) => (
                    <div key={i} className="h-8 bg-slate-200 rounded animate-pulse" />
                  ))}
                </div>
              ) : (
                <ul className="flex flex-1 flex-col gap-y-6">
                  {/* Global Menus */}
                  {globalMenus.length > 0 && (
                    <li>
                      <h4 className="px-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        Global
                      </h4>
                      <ul className="-mx-2 space-y-1">{renderMenuItems(globalMenus)}</ul>
                    </li>
                  )}

                  {/* Org Menus */}
                  {orgMenus.length > 0 && (
                    <li>
                      <h4 className="px-2 text-sm font-semibold text-slate-500 uppercase tracking-wider mb-2">
                        {activeOrg ? activeOrg.name : 'Organization'}
                      </h4>
                      <ul className="-mx-2 space-y-1">{renderMenuItems(orgMenus)}</ul>
                    </li>
                  )}
                </ul>
              )}
            </nav>

            {/* Footer Links */}
            <div className="p-4 border-t border-slate-200">
              <ul className="space-y-1">
                <li>
                  <Link
                    href="/dashboard/settings"
                    className={cn(
                      'group flex gap-x-3 rounded-md p-2 text-base font-medium transition-colors',
                      pathname === '/dashboard/settings'
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                    )}
                    onClick={onClose}
                  >
                    <Settings className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                    Settings
                  </Link>
                </li>
                <li>
                  <Link
                    href="/dashboard/help"
                    className={cn(
                      'group flex gap-x-3 rounded-md p-2 text-base font-medium transition-colors',
                      pathname === '/dashboard/help'
                        ? 'bg-blue-50 text-blue-600'
                        : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                    )}
                    onClick={onClose}
                  >
                    <HelpCircle className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                    Help & Support
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
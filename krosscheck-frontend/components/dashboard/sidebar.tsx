'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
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
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'
import { useAuth } from '@/contexts/AuthContext'
import { OrgSelector } from './org-selector'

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

export function DashboardSidebar() {
  const pathname = usePathname()
  const { org: activeOrg, memberships, switchOrg, isLoading: authLoading } = useAuth()

  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orgsLoading, setOrgsLoading] = useState(false)

  // Refetch menus whenever active org changes
  useEffect(() => {
    fetchMenus()
  }, [activeOrg?.id])

  const handleOrgSwitch = async (orgId: string) => {
    try {
      setOrgsLoading(true)
      await switchOrg(orgId) // updates context
      await fetchMenus() // reload menus for new org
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
      // const userMenus = await menuService.getUserMenus(activeOrg?.id || undefined)
      const userMenus = await menuService.getUserMenus(activeOrg?.id || undefined)
      console.log("👉 menus from API:", userMenus)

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
                  'group flex items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                  active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                  level > 0 && 'ml-4 text-xs'
                )}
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
              <div className="flex items-center gap-x-3 p-2 text-sm font-semibold text-slate-500">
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

  if (isLoading || authLoading) {
    return (
      <div className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white p-6">
        <div className="h-8 w-24 bg-slate-200 rounded animate-pulse mb-4" />
        <div className="h-10 bg-slate-200 rounded mb-4 animate-pulse" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-6 bg-slate-200 rounded animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  const globalMenus = menus.filter((m) => !m.orgId)
  const orgMenus = menus.filter((m) => m.orgId)

  return (
    <div className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white px-6 pb-4">
      <div className="flex h-16 items-center mb-1">
        <Link href="/dashboard">
          <Icons.logo />
        </Link>
      </div>
      <hr />

      {error && (
        <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded text-sm mb-4">
          {error}
        </div>
      )}

      {/* Org Selector */}
      {/* {memberships.length > 0 && (
        <div className="mb-4">
          <label className="block text-xs text-slate-500 mb-1">Organization</label>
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
            <div className="flex items-center mt-2 p-2 bg-slate-50 rounded-md">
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
      )} */}

      <div className="mt-1">
        <OrgSelector />
      </div>

      {/* Menus */}
      <nav className="flex flex-1 flex-col">
        <ul className="flex flex-1 flex-col gap-y-7">
          {/* Global Menus */}
          {globalMenus.length > 0 && (
            <li>
              {/* <h4 className="px-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                Menu
              </h4> */}
              <ul className="-mx-2 space-y-1">{renderMenuItems(globalMenus)}</ul>
            </li>
          )}

          {/* Org Menus */}
          {orgMenus.length > 0 && (
            <li>
              <h4 className="px-2 text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">
                {activeOrg ? activeOrg.name : 'Organization'}
              </h4>
              <ul className="-mx-2 space-y-1">{renderMenuItems(orgMenus)}</ul>
            </li>
          )}

          {/* Footer Links */}
          <li className="mt-auto">
            <ul className="-mx-2 space-y-1">
              <li>
                <Link
                  href="/dashboard/settings"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                    pathname === '/dashboard/settings'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <Settings className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  Settings
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/help"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                    pathname === '/dashboard/help'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <HelpCircle className="h-6 w-6 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  Help & Support
                </Link>
              </li>
            </ul>
          </li>
        </ul>
      </nav>
    </div>
  )
}

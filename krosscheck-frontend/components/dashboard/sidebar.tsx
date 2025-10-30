'use client'

import { useState, useEffect, useRef } from 'react'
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
  ChevronRight,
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

interface MenuState {
  [key: string]: boolean
}

export function DashboardSidebar() {
  const pathname = usePathname()
  const { org: activeOrg, memberships, switchOrg, isLoading: authLoading } = useAuth()

  const [menus, setMenus] = useState<MenuItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orgsLoading, setOrgsLoading] = useState(false)
  const [expandedMenus, setExpandedMenus] = useState<MenuState>({})
  const [hoverTimeout, setHoverTimeout] = useState<NodeJS.Timeout | null>(null)
  const sidebarRef = useRef<HTMLDivElement>(null)

  // Refetch menus whenever active org changes
  useEffect(() => {
    fetchMenus()
  }, [activeOrg?.id])

  // Auto-expand menus that contain the current active path
  useEffect(() => {
    if (menus.length > 0) {
      const newExpandedState: MenuState = {}
      
      const findAndExpandParent = (items: MenuItem[], targetPath: string) => {
        for (const item of items) {
          if (item.children && item.children.length > 0) {
            const hasActiveChild = item.children.some(child => 
              child.path && pathname.startsWith(child.path)
            )
            
            if (hasActiveChild) {
              newExpandedState[item.id] = true
            }
            
            findAndExpandParent(item.children, targetPath)
          }
        }
      }
      
      findAndExpandParent(menus, pathname)
      setExpandedMenus(newExpandedState)
    }
  }, [menus, pathname])

  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (hoverTimeout) clearTimeout(hoverTimeout)
    }
  }, [hoverTimeout])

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

  const toggleMenu = (menuId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault()
      e.stopPropagation()
    }
    setExpandedMenus(prev => ({
      ...prev,
      [menuId]: !prev[menuId]
    }))
  }

  const handleMouseEnter = (menuId: string) => {
    // Clear any existing timeout
    if (hoverTimeout) {
      clearTimeout(hoverTimeout)
      setHoverTimeout(null)
    }
    
    // Set a small delay before expanding to prevent flickering
    const timeout = setTimeout(() => {
      setExpandedMenus(prev => ({
        ...prev,
        [menuId]: true
      }))
    }, 50) // Small delay to ensure stable hover
    
    setHoverTimeout(timeout)
  }

  const handleMouseLeave = (menuId: string) => {
    // Set a timeout before collapsing to allow moving to children
    const timeout = setTimeout(() => {
      setExpandedMenus(prev => ({
        ...prev,
        [menuId]: false
      }))
    }, 200) // Enough time to move cursor to children
    
    setHoverTimeout(timeout)
  }

  const hasActiveChild = (children: MenuItem[]): boolean => {
    return children.some(child => {
      if (child.path && isActive(child.path)) return true
      if (child.children && child.children.length > 0) return hasActiveChild(child.children)
      return false
    })
  }

  const MenuItemComponent = ({ item, level = 0 }: { item: MenuItem; level?: number }) => {
    const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
    const active = item.path ? isActive(item.path) : false
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedMenus[item.id] || false
    const hasActiveChildren = hasChildren && hasActiveChild(item.children!)

    return (
      <li 
        className="relative"
        onMouseEnter={() => hasChildren && handleMouseEnter(item.id)}
        onMouseLeave={() => hasChildren && handleMouseLeave(item.id)}
      >
        <div className={cn(
          'group relative flex items-center',
          level === 0 && 'mb-1'
        )}>
          {/* Main Menu Item - Always clickable for navigation */}
          <Link
            href={item.path || '#'}
            className={cn(
              'flex flex-1 items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
              active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'ml-4 text-xs',
              hasActiveChildren && 'bg-blue-50 text-blue-600',
              !item.path && 'cursor-default hover:bg-transparent hover:text-slate-700'
            )}
          >
            <Icon
              className={cn(
                'h-5 w-5 shrink-0',
                active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                level > 0 && 'h-4 w-4',
                hasActiveChildren && 'text-blue-600'
              )}
            />
            <span className="flex-1 text-left">{item.title}</span>
          </Link>

          {/* Expand/Collapse Indicator (visual only, no click handler) */}
          {hasChildren && (
            <div className={cn(
              'ml-1 flex h-6 w-6 items-center justify-center transition-colors',
              active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400'
            )}>
              <ChevronDown
                className={cn(
                  'h-4 w-4 transition-transform duration-200',
                  isExpanded ? 'rotate-0' : '-rotate-90'
                )}
              />
            </div>
          )}
        </div>

        {/* Children with proper hover area */}
        {hasChildren && (
          <div
            className={cn(
              'overflow-hidden transition-all duration-300 ease-in-out',
              isExpanded ? 'max-h-96 opacity-100' : 'max-h-0 opacity-0'
            )}
          >
            <div 
              className={cn(
                'ml-4 mt-1 border-l border-slate-200 pl-3',
                level > 0 && 'ml-2'
              )}
              onMouseEnter={() => handleMouseEnter(item.id)} // Keep expanded when hovering children
            >
              <ul className="space-y-1">
                {item.children!
                  .filter(child => child.isVisible)
                  .sort((a, b) => a.order - b.order)
                  .map((child) => (
                    <MenuItemComponent key={child.id} item={child} level={level + 1} />
                  ))}
              </ul>
            </div>
          </div>
        )}
      </li>
    )
  }

  const renderMenuItems = (items: MenuItem[], level = 0) =>
    items
      .filter((i) => i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => (
        <MenuItemComponent key={item.id} item={item} level={level} />
      ))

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
    <div 
      ref={sidebarRef}
      className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white px-6 pb-4 overflow-hidden"
    >
      <div className="flex h-16 items-center mb-1 mt-4">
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
      <div className="mt-1">
        <OrgSelector />
      </div>

      {/* Menus */}
      <nav className="flex flex-1 flex-col overflow-y-auto">
        <ul className="flex flex-1 flex-col gap-y-7">
          {/* Global Menus */}
          {globalMenus.length > 0 && (
            <li>
              <ul className="-mx-2 space-y-1">
                {renderMenuItems(globalMenus)}
              </ul>
            </li>
          )}

          {/* Org Menus */}
          {orgMenus.length > 0 && (
            <li>
              <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-1">
                {activeOrg ? activeOrg.name : 'Organization'}
              </h4>
              <ul className="-mx-2 space-y-1">
                {renderMenuItems(orgMenus)}
              </ul>
            </li>
          )}

          {/* Footer Links */}
          <li className="mt-auto">
            <ul className="-mx-2 space-y-1">
              <li>
                <Link
                  href="/dashboard/settings"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-medium transition-colors',
                    pathname === '/dashboard/settings'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <Settings className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  Settings
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/help"
                  className={cn(
                    'group flex gap-x-3 rounded-md p-2 text-sm font-medium transition-colors',
                    pathname === '/dashboard/help'
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <HelpCircle className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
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
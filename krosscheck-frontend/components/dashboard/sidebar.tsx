'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  Home, LayoutDashboard, ClipboardList, BookText, FileQuestion, BarChart3,
  Users, Settings, HelpCircle, Building2, ChevronDown, ChevronRight,
  GraduationCap, BookOpen, Library, CreditCard, Layers, Banknote, FolderOpen,
  FileText, FileCheck, FilePlus, FileStack, FileCog, Wallet, Receipt, DollarSign,
  ShoppingCart, Store, PiggyBank, Coins, ChartPie, UserCircle, UserCog,
  Search, Bell, Globe, Shield, Lock, Unlock, FileArchive, FileSearch,
  FileSpreadsheet, FileSignature, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  RefreshCw, Repeat, Shuffle, Video, Image, Music, Mic, Phone, MessageSquare,
  Mail, Inbox, Send, Star, Heart, Calendar, Clock, Map, Compass, Flag,
  Trophy, Gift, Lightbulb, PenTool, School, Presentation, Notebook, Pencil, Edit3,
  CheckCircle, ClipboardCheck, ClipboardSignature, Laptop, Tablet, Smartphone, Watch, Cpu, Server, Cloud, Database,
} from "lucide-react";
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'
import { menuService, MenuItem } from '@/lib/services/menu.service'
import { handleApiError } from '@/lib/utils/error-handler'
import { useAuth } from '@/contexts/AuthContext'
import { OrgSelector } from './org-selector'
import FeedbackFormModal from './FeedbackFormModal'
import { AgentMenuItems } from './AgentMenuItems';

// Map API menu icons to Lucide icons
const iconComponents = {
  Home, LayoutDashboard, ClipboardList, BookText, FileQuestion, BarChart3,
  Users, Settings, HelpCircle, Building2, ChevronDown, ChevronRight,
  GraduationCap, BookOpen, Library, CreditCard, Layers, Banknote, FolderOpen,
  FileText, FileCheck, FilePlus, FileStack, FileCog, Wallet, Receipt, DollarSign,
  ShoppingCart, Store, PiggyBank, Coins, ChartPie, UserCircle, UserCog,
  Search, Bell, Globe, Shield, Lock, Unlock, FileArchive, FileSearch,
  FileSpreadsheet, FileSignature, ArrowLeft, ArrowRight, ArrowUp, ArrowDown,
  RefreshCw, Repeat, Shuffle, Video, Image, Music, Mic, Phone, MessageSquare,
  Mail, Inbox, Send, Star, Heart, Calendar, Clock, Map, Compass, Flag,
  Trophy, Gift, Lightbulb, PenTool, School, Presentation, Notebook, Pencil, Edit3,
  CheckCircle, ClipboardCheck, ClipboardSignature, Laptop, Tablet, Smartphone, Watch, Cpu, Server, Cloud, Database,
};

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
  const [isHovering, setIsHovering] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)

  const handleFeedbackClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setIsFeedbackModalOpen(true)
  }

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
      if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current)
    }
  }, [])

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

  const hasActiveChild = (children: MenuItem[]): boolean => {
    return children.some(child => {
      if (child.path && isActive(child.path)) return true
      if (child.children && child.children.length > 0) return hasActiveChild(child.children)
      return false
    })
  }

  const handleSidebarMouseEnter = () => {
    if (hoverTimeoutRef.current) {
      clearTimeout(hoverTimeoutRef.current)
    }
    setIsHovering(true)
  }

  const handleSidebarMouseLeave = () => {
    hoverTimeoutRef.current = setTimeout(() => {
      setIsHovering(false)
    }, 300)
  }

  const MenuItemComponent = ({ item, level = 0 }: { item: MenuItem; level?: number }) => {
    const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
    const active = item.path ? isActive(item.path) : false
    const hasChildren = item.children && item.children.length > 0
    const isExpanded = expandedMenus[item.id] || false
    const hasActiveChildren = hasChildren && hasActiveChild(item.children!)

    const handleClick = (e: React.MouseEvent) => {
      if (hasChildren) {
        e.preventDefault()
        toggleMenu(item.id)
      }
    }

    return (
      <li className="w-full">
        <div className="w-full">
          {/* Main Menu Item */}
          {item.path && !hasChildren ? (
            <Link
              href={item.path}
              className={cn(
                'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                active ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                level > 0 && 'pl-8 text-xs',
                level > 1 && 'pl-12'
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 shrink-0',
                  active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 && 'h-4 w-4'
                )}
              />
              <span className="flex-1 truncate">{item.title}</span>
            </Link>
          ) : (
            <button
              onClick={handleClick}
              className={cn(
                'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors text-left',
                active || hasActiveChildren ? 'bg-blue-50 text-blue-600' : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600',
                level > 0 && 'pl-8 text-xs',
                level > 1 && 'pl-12'
              )}
            >
              <Icon
                className={cn(
                  'h-5 w-5 shrink-0',
                  active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600',
                  level > 0 && 'h-4 w-4'
                )}
              />
              <span className="flex-1 truncate">{item.title}</span>
              {hasChildren && (
                <ChevronDown
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-200',
                    isExpanded ? 'rotate-0' : '-rotate-90',
                    active || hasActiveChildren ? 'text-blue-600' : 'text-slate-400'
                  )}
                />
              )}
            </button>
          )}
        </div>

        {/* Children */}
        {hasChildren && isExpanded && (
          <ul className="mt-1 space-y-1 w-full">
            {item.children!
              .filter(child => child.isVisible)
              .sort((a, b) => a.order - b.order)
              .map((child) => (
                <MenuItemComponent key={child.id} item={child} level={level + 1} />
              ))}
          </ul>
        )}
      </li>
    )
  }

  const renderMenuItems = (items: MenuItem[], level = 0) => {
    // Filter out children that have parentId - only show top-level items
    const topLevelItems = items.filter(item => !item.parentId || level > 0)

    return topLevelItems
      .filter((i) => i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map((item) => (
        <MenuItemComponent key={item.id} item={item} level={level} />
      ))
  }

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
    <>
      <div
        ref={sidebarRef}
        onMouseEnter={handleSidebarMouseEnter}
        onMouseLeave={handleSidebarMouseLeave}
        className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white"
      >
        {/* Header - Fixed */}
        <div className="flex-shrink-0 px-6">
          <div className="flex h-16 items-center mb-1 mt-4">
            <Link href="/dashboard">
              <Icons.logo />
            </Link>
          </div>
          <hr />

          {error && (
            <div className="bg-yellow-50 border border-yellow-200 text-yellow-700 px-3 py-2 rounded text-sm my-4">
              {error}
            </div>
          )}

          {/* Org Selector */}
          <div className="mt-4 mb-1">
            <OrgSelector />
          </div>
        </div>

        {/* Scrollable Menu Area */}
        <nav
          className={cn(
            "flex-1 px-6 pb-4 overflow-x-hidden transition-all duration-200",
            isHovering ? "overflow-y-auto" : "overflow-y-hidden"
          )}
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: '#cbd5e1 transparent'
          }}
        >
          <ul className="flex flex-col gap-y-7 w-full">
            {/* Global Menus */}
            {globalMenus.length > 0 && (
              <li className="w-full">
                <ul className="space-y-1 w-full">
                  {renderMenuItems(globalMenus)}
                </ul>
                {/* Agent Menu Items - Add here */}
                <AgentMenuItems />
              </li>
            )}


            {/* Org Menus */}
            {orgMenus.length > 0 && (
              <li className="w-full">
                <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">
                  {activeOrg ? activeOrg.name : 'Organization'}
                </h4>
                <ul className="space-y-1 w-full">
                  {renderMenuItems(orgMenus)}
                </ul>
              </li>
            )}
          </ul>

        </nav>

        {/* Footer - Fixed */}
        <div className="flex-shrink-0 px-6 pb-1 border-t border-slate-200 pt-1">
          <ul className="space-y-1 w-full">
            {/* <li>
              <Link
                href="/dashboard/settings"
                className={cn(
                  'group flex w-full gap-x-3 rounded-md p-2 text-sm font-medium transition-colors',
                  pathname === '/dashboard/settings'
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                )}
              >
                <Settings className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                <span className="truncate">Settings</span>
              </Link>
            </li> */}
            {/* <li>
              <Link
                href="/dashboard/help"
                className={cn(
                  'group flex w-full gap-x-3 rounded-md p-2 text-sm font-medium transition-colors',
                  pathname === '/dashboard/help'
                    ? 'bg-blue-50 text-blue-600'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                )}
              >
                <HelpCircle className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                <span className="truncate">Help & Support</span>
              </Link>
            </li> */}
            {/* Feedback Item */}
            <li>
              <button
                onClick={handleFeedbackClick}
                className={cn(
                  'group flex w-full gap-x-3 rounded-md p-2 text-sm font-medium transition-colors',
                  'text-slate-700 hover:bg-slate-100 hover:text-blue-600'
                )}
              >
                <MessageSquare className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                <span className="truncate">Give Feedback</span>
              </button>
            </li>
          </ul>
        </div>

        <style jsx>{`
          nav::-webkit-scrollbar {
            width: 6px;
          }
          nav::-webkit-scrollbar-track {
            background: transparent;
          }
          nav::-webkit-scrollbar-thumb {
            background: #cbd5e1;
            border-radius: 3px;
          }
          nav::-webkit-scrollbar-thumb:hover {
            background: #94a3b8;
          }
        `}</style>
      </div>

      {/* Feedback Modal */}
      <FeedbackFormModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />
    </>
  )
}
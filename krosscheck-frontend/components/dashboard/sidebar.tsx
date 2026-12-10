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
  CheckCircle, ClipboardCheck, ClipboardSignature, Laptop, Tablet, Smartphone,
  Watch, Cpu, Server, Cloud, Database, Check, Briefcase, PlayCircle,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Icons } from '@/components/icons'
import { MenuItem } from '@/lib/services/menu.service'
import { useAuth } from '@/contexts/AuthContext'
import { OrgSelector } from './org-selector'
import FeedbackFormModal from './FeedbackFormModal'
import { AgentMenuItems } from './AgentMenuItems'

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
  CheckCircle, ClipboardCheck, ClipboardSignature, Laptop, Tablet, Smartphone,
  Watch, Cpu, Server, Cloud, Database, Check, Briefcase, PlayCircle,
}

interface MenuState { [key: string]: boolean }

export function DashboardSidebar() {
  const pathname = usePathname()

  // ✅ Read structured menu buckets directly — no splitting, no isSystem guessing
  const {
    org: activeOrg,
    menus,
    managementContext,
    isLoading: authLoading,
  } = useAuth()

  const [expandedMenus, setExpandedMenus] = useState<MenuState>({})
  const [isHovering, setIsHovering] = useState(false)
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false)
  const sidebarRef = useRef<HTMLDivElement>(null)
  const hoverTimeoutRef = useRef<NodeJS.Timeout | null>(null)

  // ✅ Use the pre-split buckets from the structured response
  // Backend already filtered these correctly per user permissions
  const globalMenus = menus.globalMenus ?? []
  const orgMenus = menus.orgMenus ?? []
  const systemMenus = menus.systemMenus ?? []

  useEffect(() => {
    const allVisible = [...globalMenus, ...orgMenus, ...systemMenus]
    if (allVisible.length === 0) return
    const next: MenuState = {}
    const expand = (items: MenuItem[]) => {
      for (const item of items) {
        if (item.children?.length) {
          if (item.children.some(c => c.path && pathname.startsWith(c.path))) {
            next[item.id] = true
          }
          expand(item.children)
        }
      }
    }
    expand(allVisible)
    setExpandedMenus(next)
  }, [menus, pathname])

  useEffect(() => {
    return () => { if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current) }
  }, [])

  const isActive = (p: string) => {
    if (!p) return false
    if (p === '/dashboard') return pathname === p
    return pathname.startsWith(p)
  }

  const toggleMenu = (id: string, e?: React.MouseEvent) => {
    if (e) { e.preventDefault(); e.stopPropagation() }
    setExpandedMenus(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const hasActiveChild = (children: MenuItem[]): boolean =>
    children.some(c =>
      (c.path && isActive(c.path)) ||
      (c.children?.length && hasActiveChild(c.children))
    )

  const MenuItemComponent = ({ item, level = 0 }: { item: MenuItem; level?: number }) => {
    const Icon = iconComponents[item.icon as keyof typeof iconComponents] || LayoutDashboard
    const active = item.path ? isActive(item.path) : false
    const hasChildren = !!item.children?.length
    const isExpanded = expandedMenus[item.id] || false
    const childActive = hasChildren && hasActiveChild(item.children!)

    return (
      <li className="w-full">
        {item.path && !hasChildren ? (
          <Link
            href={item.path}
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
              active ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-8 text-xs',
              level > 1 && 'pl-12',
            )}
          >
            <Icon className={cn('h-5 w-5 shrink-0', active ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600', level > 0 && 'h-4 w-4')} />
            <span className="flex-1 truncate">{item.title}</span>
          </Link>
        ) : (
          <button
            onClick={e => { if (hasChildren) { e.preventDefault(); toggleMenu(item.id) } }}
            className={cn(
              'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors text-left',
              active || childActive ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600',
              level > 0 && 'pl-8 text-xs',
              level > 1 && 'pl-12',
            )}
          >
            <Icon className={cn('h-5 w-5 shrink-0', active || childActive ? 'text-blue-600' : 'text-slate-400 group-hover:text-blue-600', level > 0 && 'h-4 w-4')} />
            <span className="flex-1 truncate">{item.title} </span>
            {hasChildren && (
              <ChevronDown className={cn('h-4 w-4 shrink-0 transition-transform duration-200', isExpanded ? 'rotate-0' : '-rotate-90', active || childActive ? 'text-blue-600' : 'text-slate-400')} />
            )}
          </button>
        )}
        {hasChildren && isExpanded && (
          <ul className="mt-1 space-y-1 w-full">
            {item.children!.filter(c => c.isVisible).sort((a, b) => a.order - b.order).map(c => (
              <MenuItemComponent key={c.id} item={c} level={level + 1} />
            ))}
          </ul>
        )}
      </li>
    )
  }

  const renderItems = (items: MenuItem[]) =>
    items
      .filter(i => !i.parentId && i.isVisible)
      .sort((a, b) => a.order - b.order)
      .map(i => <MenuItemComponent key={i.id} item={i} />)

  if (authLoading) {
    return (
      <div className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white p-6">
        <div className="h-8 w-24 bg-slate-200 rounded animate-pulse mb-4" />
        <div className="h-10 bg-slate-200 rounded mb-4 animate-pulse" />
        <div className="space-y-3">
          {[...Array(5)].map((_, i) => <div key={i} className="h-6 bg-slate-200 rounded animate-pulse" />)}
        </div>
      </div>
    )
  }

  return (
    <>
      <div
        ref={sidebarRef}
        onMouseEnter={() => { if (hoverTimeoutRef.current) clearTimeout(hoverTimeoutRef.current); setIsHovering(true) }}
        onMouseLeave={() => { hoverTimeoutRef.current = setTimeout(() => setIsHovering(false), 300) }}
        className="hidden lg:fixed lg:inset-y-0 lg:w-72 lg:flex lg:flex-col border-r border-slate-200 bg-white"
      >
        <div className="flex-shrink-0 px-6">
          <div className="flex h-16 items-center mb-1 mt-2">
            <Link href="/dashboard"><Icons.logo /></Link>
          </div>
          <hr />
          <div className="mt-2 mb-2"><OrgSelector /></div>
        </div>

        <nav
          className={cn('flex-1 px-6 pb-4 overflow-x-hidden transition-all duration-100', isHovering ? 'overflow-y-auto' : 'overflow-y-hidden')}
          style={{ scrollbarWidth: 'thin', scrollbarColor: '#cbd5e1 transparent' }}
        >
          <ul className="flex flex-col gap-y-1 w-full">
            {managementContext?.access.canAccessManagement && (
              <li className="w-full border-b border-slate-100 pb-1">
                <Link
                  href="/dashboard/management"
                  className={cn(
                    'group flex w-full items-center gap-x-3 rounded-md p-2 text-sm font-semibold transition-colors',
                    isActive('/dashboard/management')
                      ? 'bg-blue-50 text-blue-600'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-blue-600'
                  )}
                >
                  <Shield className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                  <span className="flex-1 truncate">Management</span>
                </Link>
              </li>
            )}


            {/* 1. Global menus — visible to every logged-in user */}
            {globalMenus.length > 0 && (
              <li className="w-full border-b border-slate-100">
                <ul className="w-full">{renderItems(globalMenus)}</ul>
                {/* <AgentMenuItems /> */}
              </li>
            )}

            {/* 2. Org-specific menus — only this user's active org */}
            {orgMenus.length > 0 && (
              <li className="w-full border-b border-slate-100">
                <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider my-2">
                  {activeOrg?.name ?? 'Organization Menu'}
                </h4>
                <ul className="w-full">{renderItems(orgMenus)}</ul>
              </li>
            )}

        

            {/* 3. System / platform menus — only for users with MENU_SYSTEM_* perms */}
            {systemMenus.length > 0 && (
              <li className="w-full border-b border-slate-100">
                <h4 className="px-2 text-xs font-medium text-slate-500 uppercase tracking-wider my-2">
                  Platform Menu
                </h4>
                <ul className="space-y-1 w-full">{renderItems(systemMenus)}</ul>
              </li>
            )}

            <li className="w-full">
              <AgentMenuItems />
            </li>

            {/* Empty state — only if truly nothing came back */}
            {globalMenus.length === 0 && orgMenus.length === 0 && systemMenus.length === 0 && (
              <li className="px-2 py-4 text-xs text-slate-400">No menus available</li>
            )}
          </ul>
        </nav>

        <div className="flex-shrink-0 px-6 pb-1 border-t border-slate-200 pt-1">
          <ul className="space-y-1 w-full">
            <li>
              <button
                onClick={e => { e.preventDefault(); setIsFeedbackModalOpen(true) }}
                className="group flex w-full gap-x-3 rounded-md p-2 text-sm font-medium transition-colors text-slate-700 hover:bg-slate-100 hover:text-blue-600"
              >
                <MessageSquare className="h-5 w-5 shrink-0 text-slate-400 group-hover:text-blue-600" />
                <span className="truncate">Give Feedback</span>
              </button>
            </li>
          </ul>
        </div>

        <style jsx>{`
          nav::-webkit-scrollbar { width: 6px; }
          nav::-webkit-scrollbar-track { background: transparent; }
          nav::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
          nav::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
        `}</style>
      </div>

      <FeedbackFormModal isOpen={isFeedbackModalOpen} onClose={() => setIsFeedbackModalOpen(false)} />
    </>
  )
}
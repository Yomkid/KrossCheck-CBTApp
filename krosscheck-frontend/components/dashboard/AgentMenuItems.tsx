// components/navigation/AgentMenuItems.tsx (Alternative Simpler Version)
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAgent } from '@/hooks/use-agent';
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
  CheckCircle, ClipboardCheck, ClipboardSignature,
} from "lucide-react";

interface MenuItem {
  href: string;
  label: string;
  icon: string;
  badge?: string;
  show: boolean;
}

export function AgentMenuItems() {
  const pathname = usePathname();
  const { isAgent, isApproved, isPending, canManageAgents, isLoading } = useAgent();

  if (isLoading) return null;

  // Build menu items conditionally
  const menuItems: MenuItem[] = [
    // Agent Dashboard - show if user is an agent
    {
      href: '/agent',
      label: 'Agent Dashboard',
      icon: 'LayoutDashboard',
      show: isAgent,
    },
    // Commissions - only for approved agents
    {
      href: '/agent/commissions',
      label: 'Commissions',
      icon: 'CreditCard',
      show: isApproved,
    },
    // Sales History - only for approved agents
    {
      href: '/agent/sales',
      label: 'Sales History',
      icon: 'FileText',
      show: isApproved,
    },
    // Analytics - only for approved agents
    {
      href: '/agent/analytics',
      label: 'Analytics',
      icon: 'BarChart3',
      show: isApproved,
    },
    // Agent Settings - show if user is an agent
    {
      href: '/agent/settings',
      label: 'Agent Settings',
      icon: 'Settings',
      show: isAgent,
    },
    // Divider before admin section
    // Admin: Applications - only for users with MANAGE_AGENTS permission
    {
      href: '/agent/admin/applications',
      label: 'Agent Applications',
      icon: 'ClipboardList',
      badge: isPending ? 'NEW' : undefined,
      show: canManageAgents,
    },
    // Admin: All Agents - only for users with MANAGE_AGENTS permission
    {
      href: '/agent/admin/agents',
      label: 'Manage Agents',
      icon: 'Users',
      show: canManageAgents,
    },
    // Become an Agent CTA - only if not an agent
    {
      href: '/agent/apply',
      label: 'Become an Agent',
      icon: 'UserCircle',
      show: !isAgent,
    },
  ];

  const visibleItems = menuItems.filter(item => item.show);

  if (visibleItems.length === 0) return null;

  return (
    <div className="space-y-1">
      {visibleItems.map((item, index) => {
        const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
        const isCTA = item.href === '/agent/apply';

        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center justify-between px-3 py-2 text-sm font-medium rounded-md transition-colors ${
              isCTA
                ? 'text-green-700 bg-green-50 hover:bg-green-100 border border-green-200'
                : isActive
                ? 'bg-blue-50 text-blue-600'
                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <div className="flex items-center">
              <span className="mr-3">{item.icon}</span>
              <span>{item.label}</span>
            </div>
            {item.badge && (
              <span className="ml-auto inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-red-100 text-red-800">
                {item.badge}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}